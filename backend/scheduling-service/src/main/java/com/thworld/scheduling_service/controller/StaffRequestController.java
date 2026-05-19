package com.thworld.scheduling_service.controller;

import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftResponse;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestCreateForm;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestResponse;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.security.SecurityUser;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.service.desiredshift.DesiredShiftService;
import com.thworld.scheduling_service.service.leaverequest.LeaveRequestService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/staff-requests")
public class StaffRequestController {

    private final LeaveRequestService leaveRequestService;
    private final DesiredShiftService desiredShiftService;
    private final CommonGrpcService commonGrpcService;

    @GetMapping("/leave/{branchId}")
    public ResponseEntity<ApiResponse<List<LeaveRequestResponse>>> getAllLeaveRequest(
            @PathVariable String branchId, @RequestParam LocalDate weekStart, @RequestParam LocalDate weekEnd
    ) {
        List<LeaveRequest> leaveRequests = leaveRequestService.findAllByBranchId(UUID.fromString(branchId), weekStart, weekEnd);
        List<LeaveRequestResponse> dtos = leaveRequests.stream().map(LeaveRequestResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(dtos));
    }

    @PostMapping("/leave")
    public ResponseEntity<ApiResponse<?>> createShiftLeaveRequest(
            Authentication authentication, @RequestBody LeaveRequestCreateForm form
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        if (authUser == null || authUser.getId() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UUID userId = authUser.getId();
        var staff = commonGrpcService.getStaffByAccountId(userId, false, false, false);
        if (staff == null) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("NOT_FOUND", "Staff info not found for user!"));
        }
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID branchId = UUID.fromString(staff.getBranchId().getValue().getValue());
        LeaveRequest leaveRequest = leaveRequestService.create(branchId, staffId, form);
        return ResponseEntity.ok(ApiResponse.data(LeaveRequestResponse.fromEntity(leaveRequest)));
    }

    @PatchMapping("/leave/{requestId}/approve")
    public ResponseEntity<ApiResponse<?>> approveLeaveRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        if (authUser == null || authUser.getId() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        leaveRequestService.approveRequest(requestId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Approved successfully."));
    }

    @PatchMapping("/leave/{requestId}/reject")
    public ResponseEntity<ApiResponse<?>> rejectLeaveRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        if (authUser == null || authUser.getId() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        leaveRequestService.rejectRequest(requestId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Rejected successfully."));
    }

    @DeleteMapping("/leave/{requestId}")
    public ResponseEntity<ApiResponse<?>> deleteLeaveRequest(@PathVariable String requestId) {
        leaveRequestService.delete(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.success("Deleted successfully."));
    }

    @GetMapping("/desired-shift/{branchId}")
    public ResponseEntity<ApiResponse<List<DesiredShiftResponse>>> getAllDesiredShift(
            @PathVariable String branchId, @RequestParam LocalDate weekStart, @RequestParam LocalDate weekEnd
    ) {
        List<DesiredShift> desiredShifts = desiredShiftService.findAllByBranchId(UUID.fromString(branchId), weekStart, weekEnd);
        List<DesiredShiftResponse> dtos = desiredShifts.stream().map(DesiredShiftResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(dtos));
    }

    @PostMapping("/desired-shift")
    public ResponseEntity<ApiResponse<?>> createDesiredShiftRequest(
            Authentication authentication, @RequestBody DesiredShiftCreateForm form
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        DesiredShift desiredShift = desiredShiftService.create(form, authUser.getId());
        return ResponseEntity.ok(ApiResponse.data(DesiredShiftResponse.fromEntity(desiredShift)));
    }

    @PatchMapping("/desired-shift/{requestId}/approve")
    public ResponseEntity<ApiResponse<?>> approveDesiredShiftRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        DesiredShift desiredShift = desiredShiftService.findById(UUID.fromString(requestId));
        desiredShiftService.approve(desiredShift, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Approved successfully."));
    }

    @PatchMapping("/desired-shift/{requestId}/reject")
    public ResponseEntity<ApiResponse<?>> rejectDesiredShiftRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        DesiredShift desiredShift = desiredShiftService.findById(UUID.fromString(requestId));
        desiredShiftService.reject(desiredShift, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Rejected successfully."));
    }

    @DeleteMapping("/desired-shift/{requestId}")
    public ResponseEntity<ApiResponse<?>> deleteDesiredShiftRequest(@PathVariable String requestId) {
        desiredShiftService.delete(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.success("Deleted successfully."));
    }
}
