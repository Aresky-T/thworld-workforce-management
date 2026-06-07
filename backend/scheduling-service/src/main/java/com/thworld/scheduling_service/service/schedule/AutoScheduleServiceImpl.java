package com.thworld.scheduling_service.service.schedule;

import ai.timefold.solver.core.api.score.analysis.ScoreAnalysis;
import ai.timefold.solver.core.api.score.buildin.hardsoft.HardSoftScore;
import ai.timefold.solver.core.api.solver.ScoreAnalysisFetchPolicy;
import ai.timefold.solver.core.api.solver.SolutionManager;
import ai.timefold.solver.core.api.solver.SolverManager;
import ai.timefold.solver.core.api.solver.SolverStatus;
import ai.timefold.solver.core.api.solver.event.FinalBestSolutionEvent;
import ai.timefold.solver.core.api.solver.event.NewBestSolutionEvent;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleRequest;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleResponse;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.enumerate.*;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.*;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.solver.Job;
import com.thworld.scheduling_service.solver.ScheduleResources;
import com.thworld.scheduling_service.solver.config.ScheduleConfig;
import com.thworld.scheduling_service.solver.domain.*;
import com.thworld.scheduling_service.solver.mapper.ScheduleDomainMapper;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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
public class AutoScheduleServiceImpl implements AutoScheduleService {

    private final CommonGrpcService commonGrpcService;
    private final ScheduleRepository scheduleRepository;
    // private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final DesiredShiftRepository desiredShiftRepository;
    private final ScheduleRequirementRepository scheduleRequirementRepository;

    private final SolverManager<SchedulePlan, UUID> solverManager;
    private final SolutionManager<SchedulePlan, HardSoftScore> solutionManager;
    private final ConcurrentMap<UUID, Job> jobConcurrentMap = new ConcurrentHashMap<>();

    @Transactional
    @Override
    public AutoScheduleResponse startGeneratingSchedule(AutoScheduleRequest request) {
        UUID branchId = request.getBranchId();
        LocalDate weekStart = request.getWeekStart();
        LocalDate weekEnd = request.getWeekEnd();

        // 1. Fetch data from common-service
        com.thworld.grpc.entity.v1.Branch branch = commonGrpcService.getBranchById(branchId, false, true, true);
        if (Objects.isNull(branch)) {
            throw new SchedulingException("Branch not found with id: " + branchId);
        }

        List<com.thworld.grpc.entity.v1.Shift> shifts = branch.getShiftsList().stream()
                .filter(s -> Objects.equals(s.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                .toList();
        if (shifts.isEmpty()) {
            throw new SchedulingException("Branch data config is missing. Shifts not found.");
        }

        List<com.thworld.grpc.entity.v1.Zone> zones = branch.getZonesList().stream()
                .filter(z -> Objects.equals(z.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                .toList();
        if (zones.isEmpty()) {
            throw new SchedulingException("Branch data config is missing. Zones not found.");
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
            throw new SchedulingException("Branch data config is missing. Staff not found.");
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

        // 4. Generate schedule
        Schedule schedule = createInitialScheduleRecord(request);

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
        UUID jobId = schedule.getId();
        jobConcurrentMap.put(jobId, Job.ofSchedule(problem));

        solverManager.solveBuilder()
                .withProblemId(jobId)
                // Lấy problem data từ map (cho phép solver re-read nếu cần)
                .withProblemFinder(problemId -> jobConcurrentMap.get(problemId).schedule())
                // Callback khi solver tìm được solution tốt hơn → cập nhật map
                .withBestSolutionEventConsumer(event -> {
                    jobConcurrentMap.put(jobId, Job.ofSchedule(event.solution()));
                    log.info("[Solver] Received new best solution for job: {}", jobId);
                })
                // Callback khi solver gặp exception
                .withExceptionHandler((problemId, throwable) -> {
                    jobConcurrentMap.put(problemId, Job.ofException(throwable));
                    log.error("[Solver] ERROR - Schedule {}: {}", problemId, throwable.getMessage(), throwable);
                })
                .run();

        return AutoScheduleResponse.builder()
                .scheduleId(jobId.toString())
                .status("GENERATING")
                .message("Job đã khởi động thành công")
                .build();
    }

    @Override
    public SchedulePlan getScheduleAndCheckForExceptions(String jobId) {
        Job job = jobConcurrentMap.get(UUID.fromString(jobId));
        if (job == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No schedule found for jobId: " + jobId);
        }
        if (job.exception() != null) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Exception during solving jobId: " + jobId, job.exception());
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
    }

    @Override
    public ScoreAnalysis<HardSoftScore> analyzeSchedule(SchedulePlan schedule) {
        return solutionManager.analyze(schedule);
    }

    @Override
    public ScoreAnalysis<HardSoftScore> analyzeSchedule(SchedulePlan schedule, ScoreAnalysisFetchPolicy policy) {
        return solutionManager.analyze(schedule, policy);
    }

    @Override
    public void terminateEarly(String jobId) {
        solverManager.terminateEarly(UUID.fromString(jobId));
    }

    @Override
    public int clearJobs() {
        int count = jobConcurrentMap.size();
        jobConcurrentMap.clear();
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
            throw new SchedulingException("Solution not found for save!");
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

    @SuppressWarnings("unused")
    private void validateFeasibility(
            List<com.thworld.grpc.entity.v1.Staff> staffs,
            List<com.thworld.scheduling_service.entity.ScheduleRequirement> requirements
    ) {
        if (staffs == null || staffs.isEmpty()) {
            throw new SchedulingException("No staff available for scheduling");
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

    private Schedule createInitialScheduleRecord(AutoScheduleRequest request) {
        Schedule schedule = Schedule.builder()
                .id(UUID.randomUUID())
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

        for (LocalDate workDate = weekStart; !workDate.isAfter(weekEnd); workDate = workDate.plusDays(1)) {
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

                        String zoneCode = zone != null ? zone.getCode() : "BRANCH";
                        log.info("Day {} - [Shift: {} | Zone: {}] → Req '{}' (specificity={}, priority={}) → {} slots",
                                workDate, shift.getCode(), zoneCode,
                                bestSkillReq.getId(), bestSkillReq.calculateSpecificity(), bestSkillReq.getPriority(), count);
                        for (int i = 0; i < count; i++) {
                            assignments.add(ScheduleResources.buildAssignment(weekStart, workDate, shift, zone, bestSkillReq));
                            slotsPerDay++;
                        }
                    }

                    // For position requirement
                    List<ScheduleRequirement> matchedPositionReqs = findBestPerPositionRequirements(dailyByPositionReqs, shift.getId(), zoneId);
                    for (ScheduleRequirement posReq : matchedPositionReqs) {
                        int count = posReq.getMinStaffCount();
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
}
