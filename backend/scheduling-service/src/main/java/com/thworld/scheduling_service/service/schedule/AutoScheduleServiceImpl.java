package com.thworld.scheduling_service.service.schedule;

import ai.timefold.solver.core.api.score.analysis.ScoreAnalysis;
import ai.timefold.solver.core.api.score.buildin.hardmediumsoft.HardMediumSoftScore;
import ai.timefold.solver.core.api.solver.*;
import ai.timefold.solver.core.api.solver.event.FinalBestSolutionEvent;
import ai.timefold.solver.core.api.solver.event.NewBestSolutionEvent;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleRequest;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleResponse;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.enumerate.*;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.quota.DailyQuotaService;
import com.thworld.scheduling_service.repository.*;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.sse.SseResources;
import com.thworld.scheduling_service.utils.Messages;
import com.thworld.scheduling_service.solver.Job;
import com.thworld.scheduling_service.solver.ScheduleResources;
import com.thworld.scheduling_service.solver.config.ScheduleConfig;
import com.thworld.scheduling_service.solver.domain.*;
import com.thworld.scheduling_service.solver.mapper.ScheduleDomainMapper;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.thworld.scheduling_service.security.SecurityUser;
import com.thworld.scheduling_service.utils.GeneralResources;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class AutoScheduleServiceImpl implements AutoScheduleService<HardMediumSoftScore> {

    private final CommonGrpcService commonGrpcService;
    private final ScheduleRepository scheduleRepository;
    // private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final DesiredShiftRepository desiredShiftRepository;
    private final ScheduleRequirementRepository scheduleRequirementRepository;
    private final Messages messages;
    private final SseResources sseResources;
    private final GeneralResources generalResources;
    private final DailyQuotaService dailyQuotaService;

    private final SolverManager<SchedulePlan, UUID> solverManager;
    private final SolutionManager<SchedulePlan, HardMediumSoftScore> solutionManager;
    private final ConcurrentMap<UUID, Job> jobConcurrentMap = new ConcurrentHashMap<>();
    private final ConcurrentMap<UUID, UUID> branchJobMap = new ConcurrentHashMap<>();

    private static final long MAX_PLANNING_DAYS = 31L;
    private static final int MAX_TOTAL_SLOTS_PER_JOB = 5000;
    private static final Duration COMPLETED_JOB_TTL = Duration.ofMinutes(30);

    @Value("${scheduling.solver.max-pending-jobs:4}")
    private int maxPendingJobs;
    @Value("${scheduling.solver.daily-quota-per-user:5}")
    private int dailyAutoScheduleQuota;

    /**
     * Định kỳ mỗi 5 phút giải phóng các Job đã giải xong (NOT_SOLVING) hoặc lỗi quá 30 phút
     * nhưng không được client gọi /save hoặc DELETE, ngăn rò rỉ Heap (Memory Leak).
     */
    @org.springframework.scheduling.annotation.Scheduled(fixedRate = 300_000)
    public void evictExpiredCompletedJob() {
        Instant cutoff = Instant.now().minus(COMPLETED_JOB_TTL);
        int evicted = 0;

        for (Map.Entry<UUID, Job> entry : jobConcurrentMap.entrySet()) {
            UUID jobId = entry.getKey();
            Job job = entry.getValue();
            if (job == null) continue;

            SolverStatus status = solverManager.getSolverStatus(jobId);
            if (!SolverStatus.NOT_SOLVING.equals(status) || !job.updatedAt().isBefore(cutoff)) continue;
            if (jobConcurrentMap.remove(jobId, job)) {
                evicted++;
                if (job.schedule() != null
                        && job.schedule().getConfig() != null
                        && job.schedule().getConfig().getSchedule() != null) {
                    UUID branchId = job.schedule().getConfig().getSchedule().getBranchId();
                    branchJobMap.remove(branchId, jobId);
                }
            }
        }

        if (evicted > 0) {
            log.info("[Solver Cleanup] Evicted {} expired schedule jobs from memory", evicted);
        }
    }

    @Transactional
    @Override
    public AutoScheduleResponse startGeneratingSchedule(AutoScheduleRequest request) {
        validateDateRangeGuard(request.getWeekStart(), request.getWeekEnd());
        String currentUserStaffId = resolveCurrentStaffId();
        UUID branchId = request.getBranchId();
        LocalDate weekStart = request.getWeekStart();
        LocalDate weekEnd = request.getWeekEnd();

        // 0. Admission control — fail fast trước khi gọi gRPC/DB
        // 0.1. Pre-check hạn ngạch ngày trên Redis trước khi gọi gRPC/DB
        dailyQuotaService.checkQuotaAvailable("auto-schedule", currentUserStaffId, dailyAutoScheduleQuota);

        // 0.2. Kiểm tra giới hạn hàng đợi Solver toàn instance
        long pendingJobs = jobConcurrentMap.keySet().stream()
                .map(solverManager::getSolverStatus)
                .filter(status -> status != SolverStatus.NOT_SOLVING)
                .count();
        if (pendingJobs >= maxPendingJobs) {
            throw new SchedulingException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "SOLVER_QUEUE_FULL",
                    "Hệ thống đang bận tính toán lịch trình khác. Vui lòng thử lại sau.",
                    30L
            );
        }

        // 0.3. Chiếm khóa chi nhánh nguyên tử (Atomic Branch Lock) trước khi gọi gRPC/DB
        UUID reservedJobId = UUID.randomUUID();
        UUID activeBranchJobId = branchJobMap.compute(branchId, (bId, existingJobId) -> {
            if (existingJobId == null) {
                return reservedJobId;
            }
            // Nếu existingJobId chưa có trong jobConcurrentMap (request khác đang fetch gRPC/DB)
            // hoặc Solver đang giải (khác NOT_SOLVING) -> giữ nguyên khóa cũ
            boolean isInitializingOrSolving = !jobConcurrentMap.containsKey(existingJobId)
                    || solverManager.getSolverStatus(existingJobId) != SolverStatus.NOT_SOLVING;
            if (isInitializingOrSolving) {
                return existingJobId;
            }
            // Job cũ đã giải xong (NOT_SOLVING) -> giải phóng khóa cũ và cấp khóa mới
            return reservedJobId;
        });

        if (!reservedJobId.equals(activeBranchJobId)) {
            throw new SchedulingException(
                    HttpStatus.CONFLICT,
                    "BRANCH_JOB_RUNNING",
                    messages.get("com.thworld.scheduling_service/error.schedule_job_existing_for_branch_id")
            );
        }

        boolean solverStarted = false;
        try {
            // 1. Fetch data from common-service
            com.thworld.grpc.entity.v1.Branch branch = commonGrpcService.getBranchById(branchId, false, true, true);
            if (Objects.isNull(branch)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_not_found_with_id", branchId));
            }

            if (scheduleRepository.existsByBranchIdAndWeekStart(branchId, weekStart)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_already_exists"));
            }

            List<com.thworld.grpc.entity.v1.Shift> shifts = branch.getShiftsList().stream()
                    .filter(s -> Objects.equals(s.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                    .toList();
            if (shifts.isEmpty()) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_shifts_not_found"));
            }

            List<com.thworld.grpc.entity.v1.Zone> zones = branch.getZonesList().stream()
                    .filter(z -> Objects.equals(z.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                    .toList();
            if (zones.isEmpty()) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_zones_not_found"));
            }

            List<com.thworld.grpc.entity.v1.Staff> staffs = commonGrpcService
                    .getStaffsByBranchId(branchId, true, true, true)
                    .stream()
                    .filter(staff -> {
                        if (request.getExcludedStaffIds() == null || request.getExcludedStaffIds().isEmpty()) {
                            return true;
                        }
                        return !request.getExcludedStaffIds().contains(ScheduleDomainMapper.toJavaUUID(staff.getId()));
                    })
                    .filter(com.thworld.grpc.entity.v1.Staff::hasPositionId)
                    //.filter(staff -> !staff.getSkillsList().isEmpty())
                    .filter(staff -> staff.hasContract()
                            && Objects.equals(staff.getContract().getStatus(), com.thworld.grpc.enumerate.ContractStatus.CONTRACT_ACTIVE))
                    .toList();

            if (staffs.isEmpty()) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_staff_not_found"));
            }

            // 2. Fetch local db
            List<UUID> staffIds = staffs.stream()
                    .map(staff -> UUID.fromString(staff.getId().getValue()))
                    .toList();

            List<com.thworld.scheduling_service.entity.LeaveRequest> dailyLeaves = leaveRequestRepository
                    .findAllDailyRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, ApproveStatus.APPROVED);

            List<com.thworld.scheduling_service.entity.LeaveRequest> shiftLeaves = leaveRequestRepository
                    .findAllShiftRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, ApproveStatus.APPROVED);

            List<com.thworld.scheduling_service.entity.LeaveRequest> leaveRequests = Stream
                    .concat(dailyLeaves.stream(), shiftLeaves.stream())
                    .toList();

            List<com.thworld.scheduling_service.entity.DesiredShift> desiredShifts = desiredShiftRepository
                    .findAllByBranchIdAndWorkDateBetweenAndApproveStatus(branchId, weekStart, weekEnd, ApproveStatus.APPROVED);

            List<com.thworld.scheduling_service.entity.ScheduleRequirement> requirements = scheduleRequirementRepository
                    .findAllEffectiveByBranchId(branchId, weekStart, weekEnd, ActiveStatus.ACTIVE);

            // 3. Validation fail-fast
            //validateFeasibility(staffs, requirements);
            validateFeasibility(staffs, requirements, weekStart, weekEnd, request.getHolidays());

            // Kiểm tra & tiêu thụ quota tạo lịch tự động trong ngày (nguyên tử bằng Redis Lua Script)
            dailyQuotaService.consume("auto-schedule", currentUserStaffId, dailyAutoScheduleQuota);

            // 4. Generate schedule với đúng reservedJobId đã đặt khóa
            Schedule schedule = createInitialScheduleRecord(request, reservedJobId);

            // 5. Build timefold problem data
            ScheduleConfig scheduleConfig = ScheduleConfig.builder()
                    .schedule(schedule)
                    .planningStartDate(weekStart)
                    .planningEndDate(weekEnd)
                    .build();

            SchedulePlan problem = buildSchedulePlan(
                    staffs, shifts, zones,
                    leaveRequests, desiredShifts,
                    requirements, request
            );

            problem.setConfig(scheduleConfig);

            // 6. Run Timefold solver
            jobConcurrentMap.put(reservedJobId, Job.ofSchedule(problem));

            solverManager.solveBuilder()
                    .withProblemId(reservedJobId)
                    // Lấy problem data từ map (cho phép solver re-read nếu cần)
                    .withProblemFinder(problemId -> jobConcurrentMap.get(problemId).schedule())
                    // Callback khi solver tìm được solution tốt hơn → cập nhật map
                    .withBestSolutionEventConsumer(event -> {
                        jobConcurrentMap.put(reservedJobId, Job.ofSchedule(event.solution()));
                        log.info("[Solver] Received new best solution for job: {}", reservedJobId);
                        SchedulePlan ssePayload = event.solution();
                        ssePayload.setSolverStatus(SolverStatus.SOLVING_ACTIVE);
                        sseResources.pushScheduleEvent(currentUserStaffId, "SOLVER_NEW_BEST_SOLUTION", ssePayload);
                    }).withFinalBestSolutionEventConsumer(event -> {
                        SchedulePlan finalSolution = event.solution();
                        jobConcurrentMap.put(reservedJobId, Job.ofSchedule(finalSolution));
                        log.info("[Solver] COMPLETED for job: {}", reservedJobId);
                        finalSolution.setSolverStatus(SolverStatus.NOT_SOLVING);
                        sseResources.pushScheduleEvent(currentUserStaffId, "SOLVER_COMPLETED", finalSolution);
                    })
                    // Callback khi solver gặp exception
                    .withExceptionHandler((problemId, throwable) -> {
                        jobConcurrentMap.put(problemId, Job.ofException(throwable));
                        log.error("[Solver] ERROR - Schedule {}: {}", problemId, throwable.getMessage(), throwable);
                        sseResources.pushScheduleEvent(
                                currentUserStaffId, "SOLVER_ERROR",
                                SchedulePlan.builder()
                                        .solverStatus(SolverStatus.NOT_SOLVING)
                                        .build()
                        );
                    })
                    .run();

            solverStarted = true;

            return AutoScheduleResponse.builder()
                    .scheduleId(reservedJobId.toString())
                    .status("GENERATING")
                    .message("Job đã khởi động thành công")
                    .build();
        } finally {
            // Giải phóng khóa chi nhánh ngay lập tức nếu có lỗi xảy ra trước khi solver chạy
            if (!solverStarted) {
                branchJobMap.remove(branchId, reservedJobId);
                jobConcurrentMap.remove(reservedJobId);
            }
        }
    }

    @Override
    public SchedulePlan getScheduleAndCheckForExceptions(String jobId) {
        Job job = jobConcurrentMap.get(UUID.fromString(jobId));
        if (job == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, messages.get("com.thworld.scheduling_service/error.no_schedule_found_for_job", jobId));
        }
        if (job.exception() != null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, messages.get("com.thworld.scheduling_service/error.exception_solving_job", jobId), job.exception());
        }
        return job.schedule();
    }

    @Override
    public Collection<String> getAllJobIds() {
        return jobConcurrentMap.keySet().stream().map(UUID::toString).toList();
    }

    @Override
    public SolverStatus getJobStatus(String jobId) {
        return solverManager.getSolverStatus(UUID.fromString(jobId));
    }

    @Transactional
    @Override
    public void saveScheduleByJobId(String jobId) {
        saveSchedule(getScheduleAndCheckForExceptions(jobId));
        deleteJob(jobId);
    }

    @Override
    public ScoreAnalysis<HardMediumSoftScore> analyzeSchedule(SchedulePlan schedule) {
        return solutionManager.analyze(schedule);
    }

    @Override
    public ScoreAnalysis<HardMediumSoftScore> analyzeSchedule(SchedulePlan schedule, ScoreAnalysisFetchPolicy policy) {
        return solutionManager.analyze(schedule, policy);
    }

    @Override
    public void terminateEarly(String jobId) {
        solverManager.terminateEarly(UUID.fromString(jobId));
    }

    @Override
    public void deleteJob(String jobId) {
        UUID jobIdUuid = UUID.fromString(jobId);
        if (!jobConcurrentMap.containsKey(jobIdUuid)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_job_not_found_with_id"));
        }

        Schedule schedule = jobConcurrentMap.get(jobIdUuid).schedule().getConfig().getSchedule();
        if (schedule != null) {
            branchJobMap.remove(schedule.getBranchId());
        }
        jobConcurrentMap.remove(jobIdUuid);
    }

    @Override
    public int clearJobs() {
        int count = jobConcurrentMap.size();
        jobConcurrentMap.clear();
        branchJobMap.clear();
        return count;
    }

    /**
     * Gọi mỗi khi Timefold tìm được solution TỐT HƠN trong quá trình giải.
     * Chỉ cập nhật score để client có thể polling tiến trình — KHÔNG lưu assignments.
     */
    @SuppressWarnings("unused")
    private void onNewBestSolution(NewBestSolutionEvent<SchedulePlan> event) {
        SchedulePlan bestSoFar = event.solution();

        if (bestSoFar.getScore() == null) {
            return;
        }

        UUID scheduleId = bestSoFar.getConfig().getSchedule().getId();
        try {
            Schedule schedule = scheduleRepository.findById(scheduleId).orElse(null);
            if (schedule != null) {
                schedule.setHardScore(bestSoFar.getScore().hardScore());
                schedule.setSoftScore(bestSoFar.getScore().softScore());
                schedule.setStatus(ScheduleStatus.GENERATING);
                scheduleRepository.save(schedule);
                log.debug("[Solver] New best score for schedule {}: hard={}, soft={}",
                        scheduleId,
                        bestSoFar.getScore().hardScore(),
                        bestSoFar.getScore().softScore()
                );
            }
        } catch (Exception e) {
            // Không để lỗi DB interrupt quá trình giải
            log.warn("[Solver] Could not persist intermediate score for schedule {}: {}", scheduleId, e.getMessage());
        }
    }

    /**
     * Gọi khi solver KẾT THÚC — lưu toàn bộ assignments vào DB.
     */
    @Transactional
    protected void saveSolutionFinal(FinalBestSolutionEvent<SchedulePlan> event) {
        saveSchedule(event.solution());
    }

    private void saveSchedule(SchedulePlan solution) {
        if (solution == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.solution_not_found_for_save"));
        }

        Schedule schedule = Optional.of(solution.getConfig().getSchedule())
                .orElseThrow(() -> new EntityNotFoundException("Schedule not found."));

        schedule.setStatus(ScheduleStatus.COMPLETED);
        schedule.setHardScore(solution.getScore().hardScore());
        schedule.setMediumScore(solution.getScore().mediumScore());
        schedule.setSoftScore(solution.getScore().softScore());

        List<com.thworld.scheduling_service.entity.ScheduleAssignment> assignments = new ArrayList<>();
        for (ShiftAssignment assignment : solution.getAssignmentList()) {
            if (assignment.getShift() != null) {
                assignments.add(com.thworld.scheduling_service.entity.ScheduleAssignment.builder()
                        .schedule(schedule)
                        .requirement(assignment.getRequirement().getDbRequirement())
                        .workDate(assignment.getWorkDate())
                        .staffId(assignment.getStaffId())
                        .shiftId(assignment.getShiftId())
                        .zoneId(assignment.getZoneId())
                        .autoAssigned(true)
                        .build());
            }
        }

        schedule.setAssignments(assignments);
        scheduleRepository.save(schedule);

        log.info("Saved {} assignments for Schedule {}", assignments.size(), schedule.getId());
        int unassigned = solution.getAssignmentList().size() - assignments.size();
        log.info("[Solver] DONE — Schedule {}: {} assigned, {} unassigned, score={}",
                schedule.getId(), assignments.size(), unassigned, solution.getScore());
    }

    @SuppressWarnings("unused")
    private void handleException(UUID problemId, Throwable throwable) {
        Schedule schedule = scheduleRepository.findById(problemId).orElse(null);
        if (schedule == null) {
            log.warn("[Solver] Could not find schedule for problemId {}", problemId);
            return;
        }
        schedule.setStatus(ScheduleStatus.FAILED);
        schedule.setNote(throwable.getMessage());  // Cần thêm field notes
        scheduleRepository.save(schedule);
        log.error("[Solver] ERROR - Schedule {}: {}", problemId, throwable.getMessage());
    }

    private SchedulePlan buildSchedulePlan(
            List<com.thworld.grpc.entity.v1.Staff> staffs,
            List<com.thworld.grpc.entity.v1.Shift> shifts,
            List<com.thworld.grpc.entity.v1.Zone> zones,
            List<com.thworld.scheduling_service.entity.LeaveRequest> leaveRequests,
            List<com.thworld.scheduling_service.entity.DesiredShift> desiredShifts,
            List<com.thworld.scheduling_service.entity.ScheduleRequirement> requirements,
            AutoScheduleRequest request
    ) {
        LocalDate weekStart = request.getWeekStart();
        LocalDate weekEnd = request.getWeekEnd();
        UUID branchId = request.getBranchId();

        log.info("Building SchedulePlan for branch {} from {} to {}", branchId, weekStart, weekEnd);
        // Convert gRPC Shift entities to solver domain
        List<Shift> solverShifts = shifts.stream()
                .map(ScheduleDomainMapper::convertToSolverShift)
                .toList();

        Map<UUID, Shift> shiftByIdMap = solverShifts.stream()
                .collect(Collectors.toMap(Shift::getId, Function.identity()));

        // Convert gRPC Zone entities to solver domain
        List<Zone> solverZones = zones.stream()
                .map(ScheduleDomainMapper::convertToSolverZone)
                .toList();

        // Create leave request list (can be fetched from DB if needed)
        Map<UUID, List<UnavailableShift>> unavailableShiftsMap = leaveRequests.stream()
                .map(leaveReq -> {
                    if (leaveReq.getShiftId() == null) {
                        return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq);
                    }
                    return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq, shiftByIdMap.get(leaveReq.getShiftId()));
                })
                .collect(Collectors.groupingBy(UnavailableShift::getStaffId));

        // Create shift preference list (can be fetched from DB if needed)
        Map<UUID, List<DesiredShift>> desiredShiftsMap = desiredShifts.stream()
                .map(shiftPre -> ScheduleDomainMapper.convertToSolverDesiredShift(shiftPre, shiftByIdMap.get(shiftPre.getShiftId())))
                .collect(Collectors.groupingBy(DesiredShift::getStaffId));

        // Convert gRPC Staff entities to solver domain
        List<Staff> solverStaffs = staffs.stream()
                .map(ScheduleDomainMapper::convertToSolverStaff)
                .peek(staff -> {
                    staff.setUnavailableShifts(unavailableShiftsMap.getOrDefault(staff.getId(), Collections.emptyList()));
                    staff.setDesiredShifts(desiredShiftsMap.getOrDefault(staff.getId(), Collections.emptyList()));
                })
                .toList();

        // Create schedule requirement list (fetched from DB)
        List<ScheduleRequirement> solverRequirements = requirements.stream()
                .map(ScheduleDomainMapper::convertToScheduleRequirement)
                .toList();

        // Generate shift assignments for each staff, date, and zone
        List<ShiftAssignment> assignments = generateShiftAssignmentsVer2(
                solverStaffs, solverShifts, solverZones,
                solverRequirements, weekStart, weekEnd, request.getHolidays()
        );

        // Build the SchedulePlan
        SchedulePlan plan = SchedulePlan.builder()
                .staffList(solverStaffs)
                .shiftList(solverShifts)
                .zoneList(solverZones)
                .requirementList(solverRequirements)
                .assignmentList(assignments)
                .build();

        log.info("SchedulePlan built: {} staffs, {} shifts, {} zones, {} assignments",
                solverStaffs.size(), solverShifts.size(), solverZones.size(), assignments.size());

        return plan;
    }

    private void validateDateRangeGuard(LocalDate weekStart, LocalDate weekEnd) {
        if (weekStart == null || weekEnd == null || weekEnd.isBefore(weekStart)) {
            throw new SchedulingException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_DATE_RANGE",
                    messages.get("com.thworld.scheduling_service/error.invalid_date_range")
            );
        }
        long days = java.time.temporal.ChronoUnit.DAYS.between(weekStart, weekEnd);
        if (days > MAX_PLANNING_DAYS) {
            throw new SchedulingException(
                    HttpStatus.BAD_REQUEST,
                    "DATE_RANGE_TOO_LARGE",
                    "Khoảng thời gian lập lịch không được vượt quá %d ngày (hiện tại: %d ngày)."
                            .formatted(MAX_PLANNING_DAYS, days)
            );
        }
    }

    @SuppressWarnings("unused")
    private void validateFeasibility(
            List<com.thworld.grpc.entity.v1.Staff> staffs,
            List<com.thworld.scheduling_service.entity.ScheduleRequirement> requirements
    ) {
        if (staffs == null || staffs.isEmpty()) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.no_staff_available_for_scheduling"));
        }

        if (requirements == null || requirements.isEmpty()) {
            log.warn("No staffing requirements found - solver will run without minimum constraints");
            return;
        }

        // Check for impossible requirements (e.g., requiring more staff than available)
        long totalRequired = requirements.stream()
                .mapToInt(com.thworld.scheduling_service.entity.ScheduleRequirement::getMinStaffCount)
                .sum();

        if (totalRequired > staffs.size()) {
            log.warn("Total staff required ({}) exceeds available staff ({}) - some shifts may be unassigned",
                    totalRequired, staffs.size());
        }

        log.info("Feasibility check passed: {} staffs, {} requirements", staffs.size(), requirements.size());
    }

    private void validateFeasibility(
            List<com.thworld.grpc.entity.v1.Staff> staffs,
            List<com.thworld.scheduling_service.entity.ScheduleRequirement> requirements,
            LocalDate weekStart,
            LocalDate weekEnd,
            Set<LocalDate> holidays
    ) {
        // Tính max slots cần thiết trong 1 ngày
        // Lấy ngày có nhiều slot nhất (thường là WEEKEND hoặc HOLIDAY)
        int maxSlotsInOneDay = 0;
        for (LocalDate date = weekStart; !date.isAfter(weekEnd); date = date.plusDays(1)) {
            DayType dayType = ScheduleResources.resolveDayType(date, holidays);
            var dailyReqs = filterByDayType(
                    requirements, date, dayType,
                    com.thworld.scheduling_service.entity.ScheduleRequirement::getSpecificDate,
                    com.thworld.scheduling_service.entity.ScheduleRequirement::getDayType
            );
            int slotsToday = dailyReqs.stream().mapToInt(com.thworld.scheduling_service.entity.ScheduleRequirement::getMinStaffCount).sum();
            maxSlotsInOneDay = Math.max(maxSlotsInOneDay, slotsToday);
        }

        if (maxSlotsInOneDay > staffs.size()) {
            log.warn("[Feasibility] Ngày cần nhiều nhất {} slots nhưng chỉ có {} staff — sẽ có slot trống",
                    maxSlotsInOneDay, staffs.size());
            // Không throw exception — để solver chạy, constraint unassignedShift sẽ penalize
        }
    }

    private Schedule createInitialScheduleRecord(AutoScheduleRequest request, UUID scheduleId) {
        Schedule schedule = Schedule.builder()
                .id(scheduleId)
                .branchId(request.getBranchId())
                .scheduleName(request.getScheduleName())
                .weekStart(request.getWeekStart())
                .weekEnd(request.getWeekEnd())
                .status(ScheduleStatus.GENERATING)
                .version(1)
                .hardScore(0)
                .softScore(0)
                .algorithmUsed("TimeFold Auto-Scheduler")
                .build();
        log.info("Created initial Schedule record with ID: {}", schedule.getId());
        return schedule;
    }

    /**
     * Generates ShiftAssignment slots using Specificity-First Resolution algorithm.
     *
     * <p><b>Phase 1:</b> For each (date, shift, zone) combination, find the most specific
     * matching requirement and create slots based on its minStaffCount.</p>
     * <p><b>Phase 2:</b> Position-based requirements create additional slots (separate dimension).</p>
     *
     * <p>Specificity: specificDate(16) > dayType(8) > shiftId(4) > zoneId(2) > positionId(1).
     * When specificity is equal, lower priority number wins.</p>
     *
     * @param createDefaultSlots if true, creates 1 default slot per (shift, zone) when no requirement matches
     */
    private List<ShiftAssignment> generateShiftAssignmentsVer2(
            List<Staff> staffs,
            List<Shift> shifts,
            List<Zone> zones,
            List<ScheduleRequirement> requirements,
            LocalDate weekStart,
            LocalDate weekEnd,
            Set<LocalDate> holidays,
            boolean createDefaultSlots
    ) {
        List<ShiftAssignment> assignments = new ArrayList<>();
        // Map<UUID, Shift> shiftByIdMap = shifts.stream().collect(Collectors.toMap(Shift::getId, Function.identity()));
        // Map<UUID, Zone> zoneByIdMap = zones.stream().collect(Collectors.toMap(Zone::getId, Function.identity()));

        Map<UUID, Set<Staff>> actualStaffsBySkillId = new HashMap<>();
        List<Position> positions = new ArrayList<>();

        for (Staff staff : staffs) {
            if (staff.getPosition() != null) {
                positions.add(staff.getPosition());
            }

            for (Skill skill : staff.getSkills()) {
                actualStaffsBySkillId
                        .computeIfAbsent(skill.getSkillId(), k -> new HashSet<>())
                        .add(staff);
            }
        }

        // Tách requirements: non-position (tham gia specificity) vs position (tạo slot bổ sung)
        List<ScheduleRequirement> bySkillReqs = requirements.stream()
                .filter(req -> RequirementType.BY_SKILLS.equals(req.getType()))
                .filter(req -> req.getPositionId() == null)
                .toList();
        List<ScheduleRequirement> byPositionReqs = requirements.stream()
                .filter(req -> RequirementType.BY_POSITION.equals(req.getType()))
                .filter(req -> req.getPositionId() != null)
                .toList();

        // Tạo danh sách zone targets: tất cả zone + null (cấp branch)
        List<Zone> zoneTargets = new ArrayList<>(zones);
        zoneTargets.add(null); // null = cấp branch, không gắn zone

        LocalDate currentDate = LocalDate.now();
        for (LocalDate workDate = weekStart; !workDate.isAfter(weekEnd); workDate = workDate.plusDays(1)) {
            if (!workDate.isAfter(currentDate)) {
                log.warn("Cannot create assignment for current date or past dates {}", workDate);
                continue;
            }

            DayType dayType = ScheduleResources.resolveDayType(workDate, holidays);
            List<ScheduleRequirement> dailyByPositionReqs = filterByDayType(byPositionReqs, workDate, dayType);
            List<ScheduleRequirement> dailyBySkillReqs = filterByDayType(bySkillReqs, workDate, dayType);
            int slotsPerDay = 0;

            // ═══ PHASE 1: Position/Skill-based slots ═══
            for (Shift shift : shifts) {
                for (Zone zone : zoneTargets) {
                    UUID zoneId = zone != null ? zone.getId() : null;

                    // For skills requirement
                    ScheduleRequirement bestSkillReq = findBestMatchingRequirement(dailyBySkillReqs, shift.getId(), zoneId).orElse(null);
                    if (bestSkillReq != null) {
                        int count = RequirementType.BY_POSITION.equals(bestSkillReq.getType())
                                ? bestSkillReq.getMinStaffCount()
                                : resolveSlotCount(bestSkillReq, actualStaffsBySkillId);
                        if (assignments.size() + count > MAX_TOTAL_SLOTS_PER_JOB) {
                            throw new SchedulingException(
                                    HttpStatus.UNPROCESSABLE_ENTITY,
                                    "TOO_MANY_ASSIGNMENT_SLOTS",
                                    "Tổng số ca phân công vượt ngưỡng an toàn (%d slots). Vui lòng thu hẹp khoảng ngày hoặc định biên."
                                            .formatted(MAX_TOTAL_SLOTS_PER_JOB)
                            );
                        }
                        log.debug("Day {} - [Shift: {} | Zone: {}] → Req '{}' (specificity={}, priority={}) → {} slots",
                                workDate, shift.getCode(), zone != null ? zone.getCode() : "BRANCH",
                                bestSkillReq.getId(), bestSkillReq.calculateSpecificity(), bestSkillReq.getPriority(), count);
                        for (int i = 0; i < count; i++) {
                            assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone, bestSkillReq));
                            slotsPerDay++;
                        }
                    }

                    // For position requirement
                    List<ScheduleRequirement> matchedPositionReqs = findBestPerPositionRequirements(dailyByPositionReqs, shift.getId(), zoneId);
                    for (ScheduleRequirement posReq : matchedPositionReqs) {
                        int count = Math.min(posReq.getMinStaffCount(), staffs.size());
                        if (assignments.size() + count > MAX_TOTAL_SLOTS_PER_JOB) {
                            throw new SchedulingException(
                                    HttpStatus.UNPROCESSABLE_ENTITY,
                                    "TOO_MANY_ASSIGNMENT_SLOTS",
                                    "Tổng số ca phân công vượt ngưỡng an toàn (%d slots). Vui lòng thu hẹp khoảng ngày hoặc định biên."
                                            .formatted(MAX_TOTAL_SLOTS_PER_JOB)
                            );
                        }
                        log.info("Day {} - [Shift: {} | Zone: {} | Position: {}] → {} slots",
                                workDate, shift.getCode(),
                                zone != null ? zone.getCode() : "BRANCH",
                                posReq.getPositionId(), count);
                        for (int i = 0; i < count; i++) {
                            assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone, posReq));
                            slotsPerDay++;
                        }
                    }

                    if ((bestSkillReq == null && matchedPositionReqs.isEmpty()) && createDefaultSlots) {
                        if (assignments.size() + 1 > MAX_TOTAL_SLOTS_PER_JOB) {
                            throw new SchedulingException(
                                    HttpStatus.UNPROCESSABLE_ENTITY,
                                    "TOO_MANY_ASSIGNMENT_SLOTS",
                                    "Tổng số ca phân công vượt ngưỡng an toàn (%d slots). Vui lòng thu hẹp khoảng ngày hoặc định biên."
                                            .formatted(MAX_TOTAL_SLOTS_PER_JOB)
                            );
                        }
                        // Fallback: tạo 1 slot mặc định khi không có requirement nào match
                        log.debug("Day {} - [Shift: {} | Zone: {}] → No matching req, creating 1 default slot",
                                workDate, shift.getCode(), zone != null ? zone.getCode() : "BRANCH");
                        assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone));
                        slotsPerDay++;
                    }
                }
            }

            // ═══ PHASE 2: Position-based slots (bổ sung, dimension riêng) ═══
            /*for (ScheduleRequirement posReq : dailyByPositionReqs) {
                int count = posReq.getMinStaffCount();
                Shift targetShift = posReq.getShiftId() != null ? shiftByIdMap.get(posReq.getShiftId()) : null;
                Zone targetZone = posReq.getZoneId() != null ? zoneByIdMap.get(posReq.getZoneId()) : null;

                List<Shift> shiftsToUse = targetShift != null ? List.of(targetShift) : shifts;
                for (Shift shift : shiftsToUse) {
                    log.info("Day {} - [Position Req: {} | Shift: {} | Zone: {}] → {} slots",
                            workDate, posReq.getId(), shift.getCode(),
                            targetZone != null ? targetZone.getCode() : "ANY", count);
                    for (int i = 0; i < count; i++) {
                        assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, targetZone, posReq));
                        slotsPerDay++;
                    }
                }
            }*/

            log.info("[Slots] {}: {} slots created (dayType={})", workDate, slotsPerDay, dayType);
        }

        long totalSlots = assignments.size();
        int daysCount = Math.toIntExact(weekStart.datesUntil(weekEnd.plusDays(1)).count());
        long avgSlotsPerDay = daysCount > 0 ? totalSlots / daysCount : 0;
        log.info("[Slots] Total={}, AvgPerDay={}", totalSlots, avgSlotsPerDay);
        return assignments;
    }

    /** Overload giữ backward-compatible: mặc định KHÔNG tạo default slot */
    private List<ShiftAssignment> generateShiftAssignmentsVer2(
            List<Staff> staffs,
            List<Shift> shifts,
            List<Zone> zones,
            List<ScheduleRequirement> requirements,
            LocalDate weekStart,
            LocalDate weekEnd,
            Set<LocalDate> holidays
    ) {
        return generateShiftAssignmentsVer2(staffs, shifts, zones, requirements, weekStart, weekEnd, holidays, false);
    }

    /**
     * Tìm requirement CỤ THỂ NHẤT match tổ hợp (shiftId, zoneId).
     * <p>
     * Matching rules:
     * <ul>
     *   <li>req.shiftId != null → phải khớp targetShiftId</li>
     *   <li>req.shiftId == null → match mọi shift (wildcard)</li>
     *   <li>req.zoneId != null → phải khớp targetZoneId</li>
     *   <li>req.zoneId == null → chỉ match khi targetZoneId cũng null (cấp branch)</li>
     * </ul>
     * Sort: specificity DESC → priority ASC (số nhỏ = ưu tiên cao)
     */
    private Optional<ScheduleRequirement> findBestMatchingRequirement(
            List<ScheduleRequirement> requirements, UUID targetShiftId, UUID targetZoneId
    ) {
        return requirements.stream()
                .filter(req -> {
                    // Shift matching: non-null must match exactly, null = wildcard
                    if (req.getShiftId() != null && !req.getShiftId().equals(targetShiftId)) return false;
                    // Zone matching: non-null must match exactly, null only matches null (branch-level)
                    if (req.getZoneId() != null) return req.getZoneId().equals(targetZoneId);
                    return targetZoneId == null; // req.zoneId==null chỉ match zone==null
                })
                .max(Comparator
                        .comparingInt(ScheduleRequirement::calculateSpecificity)
                        .thenComparing(req -> req.getPriority() != null ? req.getPriority() : Integer.MAX_VALUE,
                                Comparator.reverseOrder()));
    }

    private List<ScheduleRequirement> findBestPerPositionRequirements(
            List<ScheduleRequirement> requirements, UUID targetShiftId, UUID targetZoneId
    ) {
        return requirements.stream()
                .filter(req -> {
                    if (req.getShiftId() != null && !req.getShiftId().equals(targetShiftId)) return false;
                    if (req.getZoneId() != null) return req.getZoneId().equals(targetZoneId);
                    return targetZoneId == null;
                })
                // Group by positionId → chọn best trong mỗi group
                .collect(Collectors.groupingBy(
                        ScheduleRequirement::getPositionId,
                        Collectors.maxBy(Comparator
                                .comparingInt(ScheduleRequirement::calculateSpecificity)
                                .thenComparing(
                                        req -> req.getPriority() != null ? req.getPriority() : Integer.MAX_VALUE,
                                        Comparator.reverseOrder()
                                ))
                ))
                .values().stream()
                .filter(Optional::isPresent)
                .map(Optional::get)
                .toList();
    }


    /**
     * Xác định số slot cần tạo cho 1 requirement: min(qualifiedStaffs, minStaffCount).
     * Nếu requirement không có skill requirements → trả về minStaffCount trực tiếp.
     */
    private int resolveSlotCount(ScheduleRequirement req, Map<UUID, Set<Staff>> staffsBySkillId) {
        if (req.getSkillRequirements() == null || req.getSkillRequirements().isEmpty()) {
            return req.getMinStaffCount();
        }
        return Math.min(countQualifiedStaffs(req, staffsBySkillId), req.getMinStaffCount());
    }

    @SuppressWarnings("unused")
    private List<ShiftAssignment> generateShiftAssignments(
            List<Staff> staffs,
            List<Shift> shifts,
            List<Zone> zones,
            List<ScheduleRequirement> requirements,
            LocalDate weekStart,
            LocalDate weekEnd,
            Set<LocalDate> holidays
    ) {
        List<ShiftAssignment> assignments = new ArrayList<>();
        // int totalAvailableStaffs = staffs.size();

        Map<UUID, Set<Staff>> actualStaffsBySkillId = new HashMap<>();
        for (Staff staff : staffs) {
            List<Skill> staffSkills = staff.getSkills();
            for (Skill skill : staffSkills) {
                actualStaffsBySkillId
                        .computeIfAbsent(skill.getSkillId(), k -> new HashSet<>())
                        .add(staff);
            }
        }

        // Generate assignments for each day in the planning period
        for (LocalDate workDate = weekStart; !workDate.isAfter(weekEnd); workDate = workDate.plusDays(1)) {
            DayType dayType = ScheduleResources.resolveDayType(workDate, holidays);
            List<ScheduleRequirement> dailyRequirements = filterByDayType(requirements, workDate, dayType);
            int slotsPerDay = 0;

            for (Zone zone :  zones) {
                int countForZoneOnly = resolveMinStaffForZoneOnly(zone, dailyRequirements, actualStaffsBySkillId);
                if (countForZoneOnly == 0) continue;
                log.info("Staff count for zone only [{}] = ({})", zone.getCode(), countForZoneOnly);
                for (Shift shift : shifts) {
                    for (int i = 0; i < countForZoneOnly; i++) {
                        assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone));
                        slotsPerDay++;
                    }
                }
            }

            int branchCount = resolveStaffCountForZoneNullShiftNull(dailyRequirements, actualStaffsBySkillId);
            if (branchCount > 0) {
                log.info("Staff count for branch [{}] = ({})", branchCount, branchCount);
                for (Shift shift : shifts) {
                    for (int i = 0; i < branchCount; i++) {
                        assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, null));
                        slotsPerDay++;
                    }
                }
            }

            // For each shift that needs staffing in this zone
            for (Shift shift : shifts) {
                // For non-specific zone
                /*for (int i = 0; i < branchCount; i++) {
                    assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, null));
                    slotsPerDay++;
                }*/

                // For each zone that needs staffing for this staff
                for (Zone zone : zones) {
                    // Xử lý yêu cầu nhân sự theo shift + zone
                    int count = resolveMinStaff(zone, shift, dailyRequirements, actualStaffsBySkillId);
                    if (count == 0) continue;
                    log.info("Staff count for zone [{}] and shift [{}] = ({})", zone.getCode(), shift.getCode(), count);
                    for (int i = 0; i < count; i++) {
                        assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone));
                        slotsPerDay++;
                    }
                }

                // Xử lý yêu cầu nhân sự theo shift (zone null => staff làm việc linh hoạt zone)
                /*int countForShiftOnly = resolveStaffCountForShiftOnly(shift, dailyRequirements, actualStaffsBySkillId);
                for (int i = 0; i < countForShiftOnly; i++) {
                    assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, null));
                    slotsPerDay++;
                }*/
            }

            log.info("[Slots] {}: {} slots created (dayType={})", workDate, slotsPerDay, dayType);
        }

        long totalSlots = assignments.size();
        int daysCount = Math.toIntExact(weekStart.datesUntil(weekEnd.plusDays(1)).count());
        long avgSlotsPerDay = totalSlots / daysCount;
        log.info("[Slots] Total={}, AvgPerDay={}", totalSlots, avgSlotsPerDay);
        return assignments;
    }

    private int resolveMinStaff(
            Zone zone, Shift shift,
            List<ScheduleRequirement> requirements,
            Map<UUID, Set<Staff>> staffsBySkillIdMap
    ) {
        return requirements.stream()
                .filter(req -> Objects.equals(zone.getId(), req.getZoneId())
                        && Objects.equals(shift.getId(), req.getShiftId()))
                .findFirst()
                .map(req -> Math.min(countQualifiedStaffs(req, staffsBySkillIdMap), req.getMinStaffCount()))
                .orElse(0);
        /*Optional<ScheduleRequirement> exact = requirements.stream()
                .filter(req -> Objects.equals(zone.getId(), req.getZoneId())
                        && Objects.equals(shift.getId(), req.getShiftId()))
                .findFirst();

        if (exact.isPresent()) {
            ScheduleRequirement requirement = exact.get();
            // int count = requirement.getMinStaffCount();
            return countQualifiedStaffs(requirement, staffsBySkillIdMap);
        }

        Optional<ScheduleRequirement> zoneOnly = requirements.stream()
                .filter(req -> Objects.equals(zone.getId(), req.getZoneId()) && req.getShiftId() == null)
                .findFirst();
        return zoneOnly
                .map(requirement -> countQualifiedStaffs(requirement, staffsBySkillIdMap))
                .orElse(0);*/
        // return zoneOnly.get().getMinStaffCount();
    }

    private int resolveMinStaffForZoneOnly(
            Zone zone, List<ScheduleRequirement> requirements,
            Map<UUID, Set<Staff>> staffsBySkillIdMap
    ) {
        return requirements.stream()
                .filter(req -> Objects.equals(req.getZoneId(), zone.getId()) && req.getShiftId() == null)
                .findFirst()
                //.map(req -> countQualifiedStaffs(req, staffsBySkillIdMap))
                .map(req -> Math.min(countQualifiedStaffs(req, staffsBySkillIdMap), req.getMinStaffCount()))
                .orElse(0);
    }

    // private int resolveStaffCountForShiftOnly(
    //         Shift shift, List<ScheduleRequirement> requirements,
    //         Map<UUID, Set<Staff>> staffsBySkillIdMap
    // ) {
    //     return requirements.stream()
    //             .filter(req -> Objects.equals(req.getShiftId(), shift.getId()) && req.getZoneId() == null)
    //             .findFirst()
    //             .map(req -> Math.min(countQualifiedStaffs(req, staffsBySkillIdMap), req.getMinStaffCount()))
    //             .orElse(0);
    // }

    private int resolveStaffCountForZoneNullShiftNull(
            List<ScheduleRequirement> requirements,
            Map<UUID, Set<Staff>> staffsBySkillIdMap
    ) {
        return requirements.stream()
                .filter(req -> req.getZoneId() == null && req.getShiftId() == null)
                .findFirst()
                .map(req -> Math.min(countQualifiedStaffs(req, staffsBySkillIdMap), req.getMinStaffCount()))
                .orElse(0);
    }

    private int countQualifiedStaffs(ScheduleRequirement requirement, Map<UUID, Set<Staff>> staffsBySkillId) {
        Set<UUID> requiredSkillIds = requirement.getSkillRequirements().stream()
                .map(SkillRequirement::getSkillId)
                .collect(Collectors.toSet());
        if (requiredSkillIds.isEmpty()) return 0;

        Set<Staff> result = requiredSkillIds.stream()
                .map(skillId -> staffsBySkillId.getOrDefault(skillId, Collections.emptySet()))
                .min(Comparator.comparingInt(Set::size))
                .map(HashSet::new)
                .orElse(new HashSet<>());

        for (UUID requiredSkillId : requiredSkillIds) {
            result.retainAll(staffsBySkillId.getOrDefault(requiredSkillId, Collections.emptySet()));
            if (result.isEmpty()) return 0;
        }

        return result.size();
    }

    private List<ScheduleRequirement> filterByDayType(
            List<ScheduleRequirement> requirements, LocalDate workDate, DayType dayType
    ) {
        return filterByDayType(
                requirements, workDate, dayType,
                ScheduleRequirement::getSpecificDate,
                ScheduleRequirement::getDayType
        );
    }

    private <T> List<T> filterByDayType(
            List<T> requirements, LocalDate workDate, DayType dayType,
            Function<T, LocalDate> getSpecificDateFunc,
            Function<T, DayType> getDayTypeFunc
    ) {
        return requirements.stream()
                .filter(req -> {
                    if (getSpecificDateFunc.apply(req) != null) {
                        return getSpecificDateFunc.apply(req).isEqual(workDate);
                    }
                    DayType requiredDayType = getDayTypeFunc.apply(req);
                    return requiredDayType == null || requiredDayType.equals(dayType);
                })
                .toList();
    }

    @SuppressWarnings("unused")
    private int getMinStaffForZone(Zone zone, Shift shift, List<ScheduleRequirement> requirements) {
        for (ScheduleRequirement req : requirements) {
            if (Objects.equals(zone.getId(), req.getZoneId()) && Objects.equals(shift.getId(), req.getShiftId())) {
                return req.getMinStaffCount();
            }
        }
        return 0;
    }

    private String resolveCurrentStaffId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new SchedulingException("Chưa xác thực người dùng");
        }
        SecurityUser user = (SecurityUser) authentication.getPrincipal();
        if (user == null) {
            throw new SchedulingException("Không tìm thấy thông tin người dùng đăng nhập");
        }
        var staff = generalResources.getStaffFromUserId(user.getId());
        return staff.getId().getValue();
    }
}
