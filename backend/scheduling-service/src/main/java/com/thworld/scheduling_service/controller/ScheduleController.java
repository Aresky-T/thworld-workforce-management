package com.thworld.scheduling_service.controller;

import ai.timefold.solver.core.api.score.analysis.ScoreAnalysis;
import ai.timefold.solver.core.api.score.buildin.hardsoft.HardSoftScore;
import ai.timefold.solver.core.api.solver.ScoreAnalysisFetchPolicy;
import ai.timefold.solver.core.api.solver.SolverStatus;
import com.thworld.grpc.entity.v1.Staff;
import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.dto.schedule.*;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.security.SecurityUser;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.service.desiredshift.DesiredShiftService;
import com.thworld.scheduling_service.service.leaverequest.LeaveRequestService;
import com.thworld.scheduling_service.service.schedule.AutoScheduleService;
import com.thworld.scheduling_service.service.schedule.ScheduleService;
import com.thworld.scheduling_service.service.schedulerequirement.ScheduleRequirementService;
import com.thworld.scheduling_service.solver.domain.DesiredShift;
import com.thworld.scheduling_service.solver.domain.SchedulePlan;
import com.thworld.scheduling_service.solver.mapper.ScheduleDomainMapper;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@RestController
@RequestMapping("/api/v1/schedules")
@RequiredArgsConstructor
public class ScheduleController {
    private final AutoScheduleService autoScheduleService;
    private final ScheduleService scheduleService;
    private final CommonGrpcService commonGrpcService;
    private final LeaveRequestService leaveRequestService;
    private final DesiredShiftService desiredShiftService;
    private final ScheduleRequirementService scheduleRequirementService;

    // ─────────────────────────────────────────────
    // 1. GET /api/v1/schedules — List kê tất cả job IDs
    // ─────────────────────────────────────────────
    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Collection<?>>> getSchedules() {
        return ResponseEntity.ok(ApiResponse.data(autoScheduleService.getAllJobIds()));
    }

    // ─────────────────────────────────────────────
    // 2. POST /api/v1/schedules — Gửi schedule để solve (async)
    // Request body: SchedulePlan (JSON)
    // Response: jobId (plain text UUID)
    // ─────────────────────────────────────────────
    @PostMapping("/jobs")
    public ResponseEntity<ApiResponse<AutoScheduleResponse>> triggerAutoGenerate(
            @Valid @RequestBody AutoScheduleRequest request) {
        AutoScheduleResponse response = autoScheduleService.startGeneratingSchedule(request);
        return ResponseEntity.accepted().body(ApiResponse.data(response));
    }

    // ─────────────────────────────────────────────
    // 3. GET /api/v1/schedules/{jobId} — Lấy best solution hiện tại
    // Trả về toàn bộ SchedulePlan + solverStatus
    // Client dùng API này để poll mỗi 2 giây
    // ─────────────────────────────────────────────
    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<ApiResponse<SchedulePlan>> getSchedule(@PathVariable("jobId") String jobId) {
        SchedulePlan schedule = autoScheduleService.getScheduleAndCheckForExceptions(jobId);
        SolverStatus solverStatus = autoScheduleService.getJobStatus(jobId);
        schedule.setSolverStatus(solverStatus);
        return ResponseEntity.ok(ApiResponse.data(schedule));
    }

    // ─────────────────────────────────────────────
    // 4. GET /api/v1/schedules/{jobId}/status — Chỉ lấy status + score
    // Trả về SchedulePlan nhẹ (không kèm shifts/staff)
    // ─────────────────────────────────────────────
    @GetMapping("/jobs/{jobId}/status")
    public ResponseEntity<ApiResponse<SchedulePlan>> getScheduleStatus(@PathVariable("jobId") String jobId) {
        SchedulePlan schedule = autoScheduleService.getScheduleAndCheckForExceptions(jobId);
        SolverStatus solverStatus = autoScheduleService.getJobStatus(jobId);
        var data = SchedulePlan.builder().score(schedule.getScore()).solverStatus(solverStatus).build();
        return ResponseEntity.ok(ApiResponse.data(data));
    }

    // ─────────────────────────────────────────────
    // 5. PUT /api/v1/schedules/analyze — Phân tích score breakdown
    // Request body: SchedulePlan đã solve (có staff assignments)
    // Query param: fetchPolicy (optional) — FETCH_ALL hoặc FETCH_SHALLOW
    // Response: ScoreAnalysis chi tiết từng constraint
    // ─────────────────────────────────────────────
    @PostMapping("/jobs/{jobId}/analyze")
    public ResponseEntity<ApiResponse<ScoreAnalysis<HardSoftScore>>> analyzeSchedule(
            @PathVariable("jobId") String jobId,
            @RequestParam(value = "fetchPolicy", required = false) ScoreAnalysisFetchPolicy policy) {
        SchedulePlan schedule = autoScheduleService.getScheduleAndCheckForExceptions(jobId);
        ScoreAnalysis<HardSoftScore> analysis = policy == null
                ? autoScheduleService.analyzeSchedule(schedule)
                : autoScheduleService.analyzeSchedule(schedule, policy);
        return ResponseEntity.ok(ApiResponse.data(analysis));
    }


    @PostMapping("/jobs/{jobId}/save")
    public ResponseEntity<ApiResponse<?>> saveSchedule(@PathVariable("jobId") String jobId) {
        autoScheduleService.saveScheduleByJobId(jobId);
        return ResponseEntity.ok(ApiResponse.success("success"));
    }

    // ─────────────────────────────────────────────
    // 6. DELETE /api/v1/schedules/{jobId} — Dừng solver sớm
    // Trả về best solution tại thời điểm dừng
    // ─────────────────────────────────────────────
    @DeleteMapping(value = "/jobs/{jobId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<SchedulePlan>> deleteSchedule(@PathVariable("jobId") String jobId) {
        autoScheduleService.terminateEarly(jobId);
        return getSchedule(jobId);
    }

    // ─────────────────────────────────────────────
    // 7. DELETE /api/v1/schedules/jobs — Clear Jobs
    // ─────────────────────────────────────────────
    @DeleteMapping(value = "/jobs", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<?>> clearAllJobs() {
        int count = autoScheduleService.clearJobs();
        return ResponseEntity.ok(ApiResponse.success("Cleared %d jobs".formatted(count)));
    }

    @PostMapping("/{scheduleId}/publish")
    public ResponseEntity<ApiResponse<Void>> publishSchedule(@PathVariable String scheduleId) {
        scheduleService.publishScheduleById(UUID.fromString(scheduleId));
        return ResponseEntity.ok(ApiResponse.success("Published schedule successfully!"));
    }

    @GetMapping("/branch/{branchId}")
    public ResponseEntity<ApiResponse<?>> getBranchScheduleByBranchIdAndWeekStart(
            @PathVariable String branchId, @RequestParam LocalDate weekStart, @RequestParam LocalDate weekEnd
    ) {
        UUID branchUuid = UUID.fromString(branchId);
        var branch = commonGrpcService.getBranchById(branchUuid, false, true, true);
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
                .getStaffsByBranchId(branchUuid, true, true, false)
                .stream()
                .filter(com.thworld.grpc.entity.v1.Staff::hasPositionId)
                .filter(staff -> staff.hasContract()
                        && Objects.equals(staff.getContract().getStatus(), com.thworld.grpc.enumerate.ContractStatus.CONTRACT_ACTIVE))
                .toList();

        List<com.thworld.scheduling_service.solver.domain.Zone> solverZones = zones.stream()
                .map(ScheduleDomainMapper::convertToSolverZone).toList();

        List<com.thworld.scheduling_service.solver.domain.Shift> solverShifts = shifts.stream()
                .map(ScheduleDomainMapper::convertToSolverShift).toList();

        Map<UUID, com.thworld.scheduling_service.solver.domain.Shift> shiftByIdMap = solverShifts.stream()
                .collect(Collectors.toMap(com.thworld.scheduling_service.solver.domain.Shift::getId, Function.identity()));


        List<UUID> staffIds = staffs.stream()
                .map(staff -> UUID.fromString(staff.getId().getValue()))
                .toList();

        Map<UUID, List<com.thworld.scheduling_service.solver.domain.UnavailableShift>> unavailableShiftsMap = Stream
                .concat(
                        leaveRequestService.findAllDailyRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, ApproveStatus.APPROVED).stream(),
                        leaveRequestService.findAllShiftRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, ApproveStatus.APPROVED).stream()
                )
                .map(leaveReq -> {
                    if (leaveReq.getShiftId() == null) {
                        return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq);
                    }
                    return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq, shiftByIdMap.get(leaveReq.getShiftId()));
                })
                .collect(Collectors.groupingBy(com.thworld.scheduling_service.solver.domain.UnavailableShift::getStaffId));

        List<com.thworld.scheduling_service.entity.DesiredShift> desiredShifts = desiredShiftService
                .findAllByBranchIdAndWorkDateBetweenAndApproveStatus(branchUuid, weekStart, weekEnd, ApproveStatus.APPROVED);

        Map<UUID, List<com.thworld.scheduling_service.solver.domain.DesiredShift>> desiredShiftsMap = desiredShifts.stream()
                .map(shiftPre -> ScheduleDomainMapper.convertToSolverDesiredShift(shiftPre, shiftByIdMap.get(shiftPre.getShiftId())))
                .collect(Collectors.groupingBy(DesiredShift::getStaffId));

        List<com.thworld.scheduling_service.solver.domain.Staff> solverStaffs = staffs.stream()
                .map(ScheduleDomainMapper::convertToSolverStaff)
                .peek(staff -> {
                    staff.setUnavailableShifts(unavailableShiftsMap.getOrDefault(staff.getId(), Collections.emptyList()));
                    staff.setDesiredShifts(desiredShiftsMap.getOrDefault(staff.getId(), Collections.emptyList()));
                })
                .toList();

        Schedule schedule = scheduleService.getByBranchIdAndWeekStart(branchUuid, weekStart).orElse(null);

        List<com.thworld.scheduling_service.solver.domain.ScheduleRequirement> solverRequirements = scheduleRequirementService
                .findAllEffectiveByBranchId(branchUuid, weekStart, weekEnd, ActiveStatus.ACTIVE)
                .stream()
                .map(ScheduleDomainMapper::convertToScheduleRequirement)
                .toList();

        BranchSchedule branchSchedule = BranchSchedule.builder()
                .branchId(branchId)
                .weekStart(weekStart)
                .weekEnd(weekEnd)
                .schedule(ScheduleDetails.fromEntity(schedule))
                .shifts(solverShifts)
                .zones(solverZones)
                .staffs(solverStaffs)
                .requirements(solverRequirements)
                .build();

        return ResponseEntity.ok().body(ApiResponse.data(branchSchedule));
    }

    @GetMapping("/staff/{staffId}")
    public ResponseEntity<ApiResponse<StaffSchedule>> getStaffSchedule(
            @PathVariable String staffId, @RequestParam LocalDate startDate, @RequestParam LocalDate endDate
    ) {
        UUID staffUuid = UUID.fromString(staffId);

        var staff = commonGrpcService.getStaffById(staffUuid, false, false, false);
        if (staff == null) {
            throw new SchedulingException("Staff not found with id: " + staffId);
        }

        List<StaffSchedule.ScheduleAssignmentInfo> scheduleAssignments = scheduleService
                .getByStaffIdAndDateRange(staffUuid, startDate, endDate).stream()
                .map(StaffSchedule.ScheduleAssignmentInfo::fromEntity).toList();

        UUID branchId = staff.getBranchId().hasValue() ? UUID.fromString(staff.getBranchId().getValue().getValue()) : null;
        List<com.thworld.scheduling_service.solver.domain.Zone> solverZones = new ArrayList<>();
        List<com.thworld.scheduling_service.solver.domain.Shift> solverShifts = new ArrayList<>();

        if (!scheduleAssignments.isEmpty()) {
            solverZones = commonGrpcService.getZonesByBranchId(branchId).stream()
                    .filter(z -> Objects.equals(z.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                    .map(ScheduleDomainMapper::convertToSolverZone).toList();

            solverShifts = commonGrpcService.getShiftsByBranchId(branchId).stream()
                    .filter(s -> Objects.equals(s.getStatus(), com.thworld.grpc.enumerate.ActiveStatus.ACTIVE))
                    .map(ScheduleDomainMapper::convertToSolverShift).toList();
        }


        /*Map<UUID, com.thworld.scheduling_service.solver.domain.Shift> shiftByIdMap = solverShifts.stream()
                .collect(Collectors.toMap(com.thworld.scheduling_service.solver.domain.Shift::getId, Function.identity()));

        Map<UUID, List<com.thworld.scheduling_service.solver.domain.UnavailableShift>> unavailableShiftsMap = Stream
                .concat(
                        leaveRequestService.findAllDailyRequestByStaffIdInWeek(
                                Collections.singletonList(staffUuid), startDate, endDate, ApproveStatus.APPROVED).stream(),
                        leaveRequestService.findAllShiftRequestByStaffIdInWeek(
                                Collections.singletonList(staffUuid), startDate, endDate, ApproveStatus.APPROVED).stream()
                )
                .map(leaveReq -> {
                    if (leaveReq.getShiftId() == null) {
                        return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq);
                    }
                    return ScheduleDomainMapper.convertToSolverUnavailableShift(leaveReq, shiftByIdMap.get(leaveReq.getShiftId()));
                })
                .collect(Collectors.groupingBy(com.thworld.scheduling_service.solver.domain.UnavailableShift::getStaffId));

        List<com.thworld.scheduling_service.entity.DesiredShift> desiredShifts = desiredShiftService
                .findAllByStaffIdAndWorkDateBetweenAndApproveStatus(staffUuid, startDate, endDate, ApproveStatus.APPROVED);

        Map<UUID, List<com.thworld.scheduling_service.solver.domain.DesiredShift>> desiredShiftsMap = desiredShifts.stream()
                .map(shiftPre -> ScheduleDomainMapper.convertToSolverDesiredShift(shiftPre, shiftByIdMap.get(shiftPre.getShiftId())))
                .collect(Collectors.groupingBy(DesiredShift::getStaffId));*/

        StaffSchedule staffSchedule = StaffSchedule.builder()
                .staffCode(staff.getCode())
                .staffName(staff.getFullName())
                .startDate(startDate)
                .endDate(endDate)
                .assignments(scheduleAssignments)
                .shifts(solverShifts)
                .zones(solverZones)
                .build();

        return ResponseEntity.ok().body(ApiResponse.data(staffSchedule));
    }

    @PatchMapping("/{scheduleId}")
    public ResponseEntity<ApiResponse<?>> updateBranchSchedule(
            Authentication authentication, @PathVariable String scheduleId, @RequestBody @Valid ScheduleUpdateForm form
    ) {
        Staff manager = getStaffFromAuthentication(authentication);
        UUID managerId = UUID.fromString(manager.getId().getValue());
        Schedule schedule = scheduleService.update(UUID.fromString(scheduleId), managerId, form);
        return ResponseEntity.ok(ApiResponse.data(ScheduleDetails.fromEntity(schedule)));
    }

    public Staff getStaffFromAuthentication(Authentication auth) {
        SecurityUser authUser = (SecurityUser) auth.getPrincipal();
        if (authUser == null || authUser.getId() == null) {
            throw new BadCredentialsException("Invalid credentials!");
        }
        var staff = commonGrpcService.getStaffByAccountId(authUser.getId(), false, false, false);
        if (staff == null) {
            throw new SchedulingException("NOT_FOUND", "Staff info not found for user!");
        }
        return staff;
    }
}
