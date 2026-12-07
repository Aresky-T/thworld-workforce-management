package com.thworld.scheduling_service.controller;

import com.thworld.grpc.entity.v1.Staff;
import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.dto.Version;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftFilter;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftResponse;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestCreateForm;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestFilter;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestResponse;
import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapCreateForm;
import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapFilter;
import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapResponse;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import com.thworld.scheduling_service.idempotency.annotation.Idempotent;
import com.thworld.scheduling_service.security.SecurityResources;
import com.thworld.scheduling_service.security.SecurityUser;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.service.desiredshift.DesiredShiftService;
import com.thworld.scheduling_service.service.leaverequest.LeaveRequestService;
import com.thworld.scheduling_service.service.shiftswap.ShiftSwapRequestService;
import com.thworld.scheduling_service.utils.GeneralResources;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/staff-requests")
public class StaffRequestController {

    private final LeaveRequestService leaveRequestService;
    private final DesiredShiftService desiredShiftService;
    private final ShiftSwapRequestService shiftSwapRequestService;
    private final CommonGrpcService commonGrpcService;
    private final GeneralResources generalResources;
    private final SecurityResources securityResources;

    //region --- LEAVE REQUESTS ---
    @GetMapping("/leave/branch/{branchId}")
    public ResponseEntity<ApiResponse<List<LeaveRequestResponse>>> getAllLeaveRequest(
            @PathVariable String branchId, @RequestParam LocalDate weekStart, @RequestParam LocalDate weekEnd
    ) {
        List<LeaveRequest> leaveRequests = leaveRequestService.findAllByBranchId(UUID.fromString(branchId), weekStart, weekEnd);
        List<LeaveRequestResponse> dtos = leaveRequests.stream().map(LeaveRequestResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(dtos));
    }

    @GetMapping("/leave/staff/{staffId}")
    public ResponseEntity<ApiResponse<Page<LeaveRequestResponse>>> getAllLeaveRequest(
            @PathVariable String staffId, LeaveRequestFilter filter, Pageable pageable
    ) {
        UUID staffUuid = UUID.fromString(staffId);
        var staff = commonGrpcService.getStaffById(staffUuid, false, false, false);
        if (staff == null) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("NOT_FOUND", "Staff info not found for user!"));
        }

        Page<LeaveRequest> leaveRequests = leaveRequestService.findAllByStaffId(staffUuid, filter, pageable);
        List<LeaveRequestResponse> dtos = leaveRequests.getContent().stream().map(LeaveRequestResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(new PageImpl<>(dtos, pageable, leaveRequests.getTotalElements())));
    }

    @Idempotent
    @PostMapping("/leave")
    public ResponseEntity<ApiResponse<?>> createLeaveRequest(
            Authentication authentication, @RequestBody LeaveRequestCreateForm form
    ) {
        var staff = generalResources.getStaffFromAuthentication(authentication);
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID branchId = UUID.fromString(staff.getBranchId().getValue().getValue());
        LeaveRequest leaveRequest = leaveRequestService.create(branchId, staffId, form);
        return ResponseEntity.ok(ApiResponse.data(LeaveRequestResponse.fromEntity(leaveRequest)));
    }

    @Idempotent
    @PatchMapping("/leave/{requestId}/approve")
    public ResponseEntity<ApiResponse<?>> approveLeaveRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        leaveRequestService.approveRequest(requestId, managerId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Approved successfully."));
    }

    @Idempotent
    @PatchMapping("/leave/{requestId}/reject")
    public ResponseEntity<ApiResponse<?>> rejectLeaveRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        leaveRequestService.rejectRequest(requestId, managerId , authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Rejected successfully."));
    }

    @DeleteMapping("/leave/{requestId}")
    public ResponseEntity<ApiResponse<?>> deleteLeaveRequest(@PathVariable String requestId) {
        leaveRequestService.delete(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.success("Deleted successfully."));
    }

    @GetMapping("/leave/{requestId}")
    public ResponseEntity<ApiResponse<LeaveRequestResponse>> getLeaveRequestById(@PathVariable String requestId) {
        LeaveRequest leaveRequest = leaveRequestService.findById(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.data(LeaveRequestResponse.fromEntity(leaveRequest)));
    }
    //endregion

    //region --- DESIRED SHIFT REQUESTS ---
    @GetMapping("/desired-shift/branch/{branchId}")
    public ResponseEntity<ApiResponse<List<DesiredShiftResponse>>> getAllDesiredShift(
            @PathVariable String branchId, @RequestParam LocalDate weekStart, @RequestParam LocalDate weekEnd
    ) {
        List<DesiredShift> desiredShifts = desiredShiftService.findAllByBranchId(UUID.fromString(branchId), weekStart, weekEnd);
        List<DesiredShiftResponse> dtos = desiredShifts.stream().map(DesiredShiftResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(dtos));
    }

    @GetMapping("/desired-shift/staff/{staffId}")
    public ResponseEntity<ApiResponse<Page<DesiredShiftResponse>>> getAllDesiredShift(
            @PathVariable String staffId, DesiredShiftFilter filter, Pageable pageable
    ) {
        UUID staffUuid = UUID.fromString(staffId);
        var staff = commonGrpcService.getStaffById(staffUuid, false, false, false);
        if (staff == null) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("NOT_FOUND", "Staff info not found for user!"));
        }

        Page<DesiredShift> leaveRequests = desiredShiftService.findAllByStaffId(staffUuid, filter, pageable);
        List<DesiredShiftResponse> dtos = leaveRequests.getContent().stream().map(DesiredShiftResponse::fromEntity).toList();
        return ResponseEntity.ok(ApiResponse.data(new PageImpl<>(dtos, pageable, leaveRequests.getTotalElements())));
    }

    @Idempotent
    @PostMapping("/desired-shift")
    public ResponseEntity<ApiResponse<?>> createDesiredShiftRequest(
            Authentication authentication, @RequestBody DesiredShiftCreateForm form
    ) {
        SecurityUser authUser = (SecurityUser) authentication.getPrincipal();
        if (authUser == null || authUser.getId() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        DesiredShift desiredShift = desiredShiftService.create(form, authUser.getId());
        return ResponseEntity.ok(ApiResponse.data(DesiredShiftResponse.fromEntity(desiredShift)));
    }

    @Idempotent
    @PatchMapping("/desired-shift/{requestId}/approve")
    public ResponseEntity<ApiResponse<?>> approveDesiredShiftRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        desiredShiftService.approve(UUID.fromString(requestId), managerId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Approved successfully."));
    }

    @Idempotent
    @PatchMapping("/desired-shift/{requestId}/reject")
    public ResponseEntity<ApiResponse<?>> rejectDesiredShiftRequest(
            Authentication authentication, @PathVariable String requestId
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        DesiredShift desiredShift = desiredShiftService.findById(UUID.fromString(requestId));
        desiredShiftService.reject(UUID.fromString(requestId), managerId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Rejected successfully."));
    }

    @DeleteMapping("/desired-shift/{requestId}")
    public ResponseEntity<ApiResponse<?>> deleteDesiredShiftRequest(@PathVariable String requestId) {
        desiredShiftService.delete(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.success("Deleted successfully."));
    }

    @GetMapping("/desired-shift/{requestId}")
    public ResponseEntity<ApiResponse<DesiredShiftResponse>> getDesiredShiftRequestById(@PathVariable String requestId) {
        DesiredShift desiredShift = desiredShiftService.findById(UUID.fromString(requestId));
        return ResponseEntity.ok(ApiResponse.data(DesiredShiftResponse.fromEntity(desiredShift)));
    }
    //endregion

    //region --- SHIFT SWAP REQUESTS ---
    //region GET

    @GetMapping("/shift-swap/{requestId}")
    public ResponseEntity<ApiResponse<ShiftSwapResponse>> getShiftSwapRequestById(@PathVariable String requestId) {
        return convertToResponse(shiftSwapRequestService.findById(UUID.fromString(requestId)));
    }

    @GetMapping("/shift-swap/branch/{branchId}")
    public ResponseEntity<ApiResponse<Page<ShiftSwapResponse>>> getOtherStaffsInBranchOpenShiftSwapRequests(
            Authentication authentication, @PathVariable String branchId,
            @RequestParam LocalDate startDate, @RequestParam LocalDate endDate,
            Pageable pageable
    ) {
        var staff = generalResources.getStaffFromAuthentication(authentication);
        UUID staffId = UUID.fromString(staff.getId().getValue());

        Page<ShiftSwapRequest> requests = shiftSwapRequestService
                .findOpenByBranch(UUID.fromString(branchId), startDate, endDate, staffId, pageable);
        return convertToResponses(pageable, requests);
    }

    @GetMapping("/shift-swap/branch/{branchId}/manager")
    public ResponseEntity<ApiResponse<Page<ShiftSwapResponse>>> getBranchShiftSwapRequestsForManager(
            @PathVariable String branchId,
            @RequestParam LocalDate startDate, @RequestParam LocalDate endDate,
            @RequestParam(required = false) String status,
            Pageable pageable
    ) {
        ShiftSwapStatus statusEnum = GeneralResources.isNullOrEmpty(status) ? null : ShiftSwapStatus.fromId(status);
        Page<ShiftSwapRequest> requests = shiftSwapRequestService
                .findByBranchId(UUID.fromString(branchId), startDate, endDate, statusEnum, pageable);
        return convertToResponses(pageable, requests);
    }

    @GetMapping("/shift-swap/staff/{staffId}")
    public ResponseEntity<ApiResponse<Page<ShiftSwapResponse>>> getMyShiftSwapRequests(
            @PathVariable String staffId,
            @RequestParam LocalDate startDate, @RequestParam LocalDate endDate,
            ShiftSwapFilter filter, Pageable pageable
    ) {
        UUID staffUuid = UUID.fromString(staffId);
        Page<ShiftSwapRequest> requests = shiftSwapRequestService
                .findByStaffId(staffUuid, startDate, endDate, filter, pageable);
        return convertToResponses(pageable, requests);
    }

    @GetMapping("/shift-swap/accepted/{staffId}")
    public ResponseEntity<ApiResponse<Page<ShiftSwapResponse>>> getAcceptedShiftSwapRequests(
            @PathVariable String staffId,
            @RequestParam LocalDate startDate, @RequestParam LocalDate endDate,
            ShiftSwapFilter filter, Pageable pageable
    ) {
        UUID staffUuid = UUID.fromString(staffId);
        Page<ShiftSwapRequest> requests = shiftSwapRequestService
                .findAcceptedByStaffId(staffUuid, startDate, endDate, filter, pageable);
        return convertToResponses(pageable, requests);
    }
    //endregion
    //region POST

    @Idempotent
    @PostMapping("/shift-swap")
    public ResponseEntity<ApiResponse<?>> createShiftSwapRequest(
            Authentication authentication, @RequestBody ShiftSwapCreateForm form
    ) {
        var staff = generalResources.getStaffFromAuthentication(authentication);
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID branchId = UUID.fromString(staff.getBranchId().getValue().getValue());
        ShiftSwapRequest request = shiftSwapRequestService.create(branchId, staffId, form);
        return ResponseEntity.ok(ApiResponse.data(ShiftSwapResponse.fromEntity(request)));
    }
    //endregion
    //region PATCH

    @Idempotent
    @PatchMapping("/shift-swap/{requestId}/accept")
    public ResponseEntity<ApiResponse<?>> acceptShiftSwapRequest(
            Authentication authentication, @PathVariable String requestId, @RequestBody Version<Integer> version
    ) {
        UUID staffId = generalResources.getStaffIdFromAuthentication(authentication);
        shiftSwapRequestService.accept(UUID.fromString(requestId), version.getVersion(), staffId);
        return ResponseEntity.ok(ApiResponse.success("Accepted successfully."));
    }

    @Idempotent
    @PatchMapping("/shift-swap/{requestId}/cancel")
    public ResponseEntity<ApiResponse<?>> cancelShiftSwapRequest(
            Authentication authentication, @PathVariable String requestId, @RequestBody Version<Integer> version
    ) {
        UUID staffId = generalResources.getStaffIdFromAuthentication(authentication);
        shiftSwapRequestService.cancel(UUID.fromString(requestId), version.getVersion(), staffId);
        return ResponseEntity.ok(ApiResponse.success("Cancelled successfully."));
    }

    @Idempotent
    @PatchMapping("/shift-swap/{requestId}/approve")
    public ResponseEntity<ApiResponse<?>> approveShiftSwapRequest(
            Authentication authentication, @PathVariable String requestId, @RequestBody Version<Integer> version
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        shiftSwapRequestService.approve(UUID.fromString(requestId), version.getVersion(), managerId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Approved successfully."));
    }

    @Idempotent
    @PatchMapping("/shift-swap/{requestId}/reject")
    public ResponseEntity<ApiResponse<?>> rejectShiftSwapRequest(
            Authentication authentication, @PathVariable String requestId, @RequestBody Version<Integer> version
    ) {
        SecurityUser authUser = securityResources.getCurrentUser();
        UUID managerId = generalResources.getStaffIdFromAuthentication(authentication);
        shiftSwapRequestService.reject(UUID.fromString(requestId), version.getVersion(), managerId, authUser.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Rejected successfully."));
    }
    //endregion
    //region DELETE

    @DeleteMapping("/shift-swap/{requestId}")
    public ResponseEntity<ApiResponse<?>> deleteShiftSwapRequest(@PathVariable String requestId, @RequestBody Version<Integer> version) {
        shiftSwapRequestService.delete(UUID.fromString(requestId), version.getVersion());
        return ResponseEntity.ok(ApiResponse.success("Deleted successfully."));
    }
    //endregion

    private ResponseEntity<ApiResponse<Page<ShiftSwapResponse>>> convertToResponses(Pageable pageable, Page<ShiftSwapRequest> requests) {
        Set<UUID> staffIds = Stream.concat(
                requests.stream().map(ShiftSwapRequest::getRequesterId).filter(Objects::nonNull),
                requests.stream().map(ShiftSwapRequest::getTargetId).filter(Objects::nonNull)
        ).collect(Collectors.toSet());

        Map<UUID, Staff> staffMap = commonGrpcService.getStaffsByIds(staffIds, false, false, false)
                .stream().collect(Collectors.toMap(s -> UUID.fromString(s.getId().getValue()), Function.identity()));

        List<ShiftSwapResponse> dtos = requests.stream()
                .map(ShiftSwapResponse::fromEntity)
                .peek(dto -> {
                    UUID requesterId = dto.getRequesterId();
                    Staff requester = staffMap.get(requesterId);
                    if (requester != null) {
                        dto.setRequesterCode(requester.getCode());
                        dto.setRequesterName(requester.getFullName());
                    }

                    UUID targetId = dto.getTargetId();
                    Staff targetStaff = staffMap.get(targetId);
                    if (targetStaff != null) {
                        dto.setTargetStaffCode(targetStaff.getCode());
                        dto.setTargetStaffName(targetStaff.getFullName());
                    }
                })
                .toList();
        return ResponseEntity.ok(ApiResponse.data(new PageImpl<>(dtos, requests.getPageable(), requests.getTotalElements())));
    }

    private ResponseEntity<ApiResponse<ShiftSwapResponse>> convertToResponse(ShiftSwapRequest request) {
        Set<UUID> staffIds = Set.of(request.getRequesterId(), request.getTargetId());

        Map<UUID, Staff> staffMap = commonGrpcService.getStaffsByIds(staffIds, false, false, false)
                .stream().collect(Collectors.toMap(s -> UUID.fromString(s.getId().getValue()), Function.identity()));

        ShiftSwapResponse dto = ShiftSwapResponse.fromEntity(request);
        Staff requester = staffMap.get(dto.getRequesterId());
        if (requester != null) {
            dto.setRequesterCode(requester.getCode());
            dto.setRequesterName(requester.getFullName());
        }

        UUID targetId = dto.getTargetId();
        Staff targetStaff = staffMap.get(targetId);
        if (targetStaff != null) {
            dto.setTargetStaffCode(targetStaff.getCode());
            dto.setTargetStaffName(targetStaff.getFullName());
        }

        return ResponseEntity.ok(ApiResponse.data(dto));
    }
    //endregion
}
