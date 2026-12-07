package com.thworld.scheduling_service.service.shiftswap;

import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapCreateForm;
import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapFilter;
import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import com.thworld.scheduling_service.enumerate.ShiftSwapType;
import com.thworld.scheduling_service.event.ShiftSwapAcceptedEvent;
import com.thworld.scheduling_service.event.ShiftSwapApprovedEvent;
import com.thworld.scheduling_service.event.ShiftSwapRejectedEvent;
import com.thworld.scheduling_service.event.ShiftSwapSentEvent;
import com.thworld.scheduling_service.event.publisher.RedisEventPublisher;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ShiftSwapRequestRepository;
import com.thworld.scheduling_service.repository.ScheduleAssignmentRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.utils.DateUtils;
import com.thworld.scheduling_service.utils.GeneralResources;
import com.thworld.scheduling_service.utils.JpaSpecUtils;
import com.thworld.scheduling_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;


@Slf4j
@Service
@RequiredArgsConstructor
public class ShiftSwapRequestServiceImpl implements ShiftSwapRequestService {

    private final ShiftSwapRequestRepository shiftSwapRequestRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    private final CommonGrpcService commonGrpcService;
    private final RedisEventPublisher redisEventPublisher;
    private final Messages messages;

    private static final Set<String> ALLOWED_SHIFT_SWAP_SORT_FIELDS = Set.of(
            "id", "swapType", "status", "desiredWorkDate",
            "approvedAt", "acceptedAt", "expiresAt",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<ShiftSwapRequest> findByBranchId(
            UUID branchId, LocalDate startDate, LocalDate endDate, ShiftSwapStatus status, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(
                pageable, ALLOWED_SHIFT_SWAP_SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"), MAX_PAGE_SIZE);
        return shiftSwapRequestRepository
                .findByBranchIdWithFilter(branchId, startDate, endDate, status, safePageable);
    }

    @Override
    public Page<ShiftSwapRequest> findOpenByBranch(
            UUID branchId, LocalDate startDate, LocalDate endDate, UUID excludeStaffId, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(
                pageable, ALLOWED_SHIFT_SWAP_SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"), MAX_PAGE_SIZE);
        return shiftSwapRequestRepository.findByBranchIdWithoutRequesterId(
                branchId, excludeStaffId, startDate, endDate, ShiftSwapStatus.OPEN, safePageable);
    }

    @Override
    public Page<ShiftSwapRequest> findByStaffId(
            UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(
                pageable, ALLOWED_SHIFT_SWAP_SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"), MAX_PAGE_SIZE);
        ShiftSwapType swapType = GeneralResources.isNullOrEmpty(filter.getSwapType())
                ? ShiftSwapType.fromId(filter.getSwapType()) : null;
        ShiftSwapStatus status = GeneralResources.isNullOrEmpty(filter.getStatus())
                ? ShiftSwapStatus.fromId(filter.getStatus()) : null;

        return shiftSwapRequestRepository
                .findByRequesterIdWithFilter(staffId, startDate, endDate, swapType, status, safePageable);
    }

    @Override
    public Page<ShiftSwapRequest> findAcceptedByStaffId(
            UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(
                pageable, ALLOWED_SHIFT_SWAP_SORT_FIELDS, Sort.by(Sort.Direction.DESC, "createdAt"), MAX_PAGE_SIZE);
        ShiftSwapType swapType = GeneralResources.isNullOrEmpty(filter.getSwapType())
                ? ShiftSwapType.fromId(filter.getSwapType()) : null;
        ShiftSwapStatus status = GeneralResources.isNullOrEmpty(filter.getStatus())
                ? ShiftSwapStatus.fromId(filter.getStatus()) : null;

        return shiftSwapRequestRepository
                .findByTargetIdWithFilter(staffId, startDate, endDate, swapType, status, safePageable);
    }

    @Override
    public ShiftSwapRequest findById(UUID id) {
        return shiftSwapRequestRepository.findById(id)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", id)));
    }

    @Override
    @Transactional
    public ShiftSwapRequest create(UUID branchId, UUID staffId, ShiftSwapCreateForm form) {
        ScheduleAssignment requesterSchedule = scheduleAssignmentRepository.findById(form.getRequesterAssignmentId())
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.requester_assignment_not_found")));

        // Validate that the assignment belongs to the requesting branch
        if (!requesterSchedule.getSchedule().getBranchId().equals(branchId)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requester_schedule_does_not_belong_to_branch"));
        }

        // Validate that the assignment belongs to the requesting staff
        if (!requesterSchedule.getStaffId().equals(staffId)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.assignment_does_not_belong_to_staff"));
        }

        // Check duplicate request for the same shifts in once day
        if (shiftSwapRequestRepository.existsByRequesterIdAndRequesterAssignmentIdAndStatusIn(
                staffId, requesterSchedule.getId(),
                List.of(ShiftSwapStatus.OPEN, ShiftSwapStatus.ACCEPTED, ShiftSwapStatus.APPROVED))) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_already_exists"));
        }

        // Check if the shift assignment is in the past
        if (!DateUtils.isInRange(requesterSchedule.getWorkDate(), form.getStartDate(), form.getEndDate())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requester_schedule_start_date_not_in_range"));
        }

        if (requesterSchedule.getWorkDate().isBefore(LocalDate.now())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.cannot_swap_past_shift"));
        }

        // Check swap type
        ShiftSwapType swapType = ShiftSwapType.fromId(form.getSwapType());
        if (swapType == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_swap_type", form.getSwapType()));
        }

        com.thworld.grpc.entity.v1.Shift requesterShift = commonGrpcService.getShiftById(requesterSchedule.getShiftId());
        LocalDateTime requesterShiftStart = requesterSchedule.getWorkDate()
                .atTime(LocalTime.parse(requesterShift.getStartTime().getValue()));

        // Set default expiry for new request
        LocalDateTime defaultExpiry = requesterShiftStart.minusHours(2);

        // For SWAP, desiredShiftId and desiredWorkDate are required
        if (swapType == ShiftSwapType.SWAP) {
            if (form.getDesiredShiftId() == null || form.getDesiredWorkDate() == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.desired_shift_and_work_date_required"));
            }

            if (form.getDesiredShiftId().equals(requesterSchedule.getShiftId())
                    && form.getDesiredWorkDate().equals(requesterSchedule.getWorkDate())) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.desired_shift_cannot_be_same_as_swap"));
            }

            if (form.getDesiredWorkDate().isBefore(LocalDate.now())) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.desired_work_date_cannot_be_in_past"));
            }

            // Verify requester doesn't have an overlapping shift on desiredWorkDate
            com.thworld.grpc.entity.v1.Shift desiredShift = commonGrpcService.getShiftById(form.getDesiredShiftId());
            if (desiredShift != null && desiredShift.hasStartTime() && desiredShift.hasEndTime()) {
                LocalTime desiredStart = toLocalTime(desiredShift.getStartTime());
                LocalTime desiredEnd = toLocalTime(desiredShift.getEndTime());
                validateNoOverlap(
                        staffId,
                        form.getDesiredWorkDate(),
                        requesterSchedule.getId(),
                        desiredStart,
                        desiredEnd,
                        messages.get("com.thworld.scheduling_service/error.conflicting_shift_desired_date")
                );

                LocalDateTime desiredShiftStart = form.getDesiredWorkDate()
                        .atTime(LocalTime.parse(desiredShift.getStartTime().getValue()));
                if (desiredShiftStart.isBefore(requesterShiftStart)) {
                    defaultExpiry = desiredShiftStart.minusHours(2);
                }
            }
        }

        if (!LocalDateTime.now().isBefore(defaultExpiry)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.not_enough_time_before_shift"));
        }

        ShiftSwapRequest request = ShiftSwapRequest.builder()
                .branchId(branchId)
                .requesterId(staffId)
                .requesterAssignment(requesterSchedule)
                .swapType(swapType)
                .status(ShiftSwapStatus.OPEN)
                .desiredShiftId(form.getDesiredShiftId())
                .desiredWorkDate(form.getDesiredWorkDate())
                .reason(form.getReason())
                //.targetApprovedStatus(ApproveStatus.WAIT_FOR_APPROVE)
                //.managerApprovedStatus(ApproveStatus.WAIT_FOR_APPROVE)
                .expiresAt(form.getExpiresAt() != null ? form.getExpiresAt() : defaultExpiry)
                .build();

        ShiftSwapRequest createdReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapSentEvent.builder()
                        .requestId(createdReq.getId())
                        .branchId(createdReq.getBranchId())
                        .requesterId(createdReq.getRequesterId())
                        .swapType(createdReq.getSwapType().getId())
                        .requesterShiftId(requesterSchedule.getShiftId())
                        .requesterWorkDate(requesterSchedule.getWorkDate())
                        .desiredShiftId(createdReq.getDesiredShiftId())
                        .desiredWorkDate(createdReq.getDesiredWorkDate())
                        .build()
        );

        return createdReq;
    }

    @Override
    @Transactional
    public void accept(UUID requestId, Integer version, UUID accepterId) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", requestId)));

        checkVersion(request, version);

        if (request.getExpiresAt() != null && !request.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_has_expired"));
        }

        if (request.getStatus() != ShiftSwapStatus.OPEN) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.request_not_open"));
        }

        if (request.getRequesterId().equals(accepterId)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.cannot_accept_own_request"));
        }

        // Verify Position Compatibility
        com.thworld.grpc.entity.v1.Staff accepter = commonGrpcService.getStaffById(accepterId, true, false, false);
        com.thworld.grpc.entity.v1.Staff requester = commonGrpcService.getStaffById(request.getRequesterId(), true, false, false);
        if (accepter == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.accepter_staff_info_not_found"));
        }
        if (requester == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requester_staff_info_not_found"));
        }
        var accepterBranch = accepter.getBranchId().hasValue() ? accepter.getBranchId().getValue() : null;
        var requesterBranch = requester.getBranchId().hasValue() ? requester.getBranchId().getValue() : null;
        if (accepterBranch == null || requesterBranch == null || !accepterBranch.getValue().equals(requesterBranch.getValue())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_mismatch"));
        }
        UUID branchId = UUID.fromString(accepterBranch.getValue());

        if (accepter.hasPosition() && requester.hasPosition()) {
            String accepterPosCode = accepter.getPosition().getCode();
            String requesterPosCode = requester.getPosition().getCode();
            if (!accepterPosCode.equals(requesterPosCode)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.position_mismatch", accepter.getPosition().getName(), requester.getPosition().getName()));
            }
        }

        // Check that B is not already scheduled for the requester's shift on the requester's date, and check time overlap
        ScheduleAssignment requesterAssignment = request.getRequesterAssignment();
        com.thworld.grpc.entity.v1.Shift reqShift = commonGrpcService.getShiftById(requesterAssignment.getShiftId());
        if (reqShift != null && reqShift.hasStartTime() && reqShift.hasEndTime()) {
            LocalTime reqStart = toLocalTime(reqShift.getStartTime());
            LocalTime reqEnd = toLocalTime(reqShift.getEndTime());
            validateNoOverlap(
                    accepterId,
                    requesterAssignment.getWorkDate(),
                    null,
                    reqStart,
                    reqEnd,
                    messages.get("com.thworld.scheduling_service/error.conflicting_shift_requester_date")
            );
        }

        // For SWAP: find B's assignment that matches the desired shift
        if (request.getSwapType() == ShiftSwapType.SWAP) {
            ScheduleAssignment targetAssignment = scheduleAssignmentRepository
                    .findByStaffIdAndShiftIdAndWorkDate(accepterId, request.getDesiredShiftId(), request.getDesiredWorkDate())
                    .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.no_shift_to_swap")));

            // Check if requester A has a conflict on B's shift (desiredShiftId, desiredWorkDate)
            com.thworld.grpc.entity.v1.Shift desShift = commonGrpcService.getShiftById(request.getDesiredShiftId());
            if (desShift != null && desShift.hasStartTime() && desShift.hasEndTime()) {
                LocalTime desStart = toLocalTime(desShift.getStartTime());
                LocalTime desEnd = toLocalTime(desShift.getEndTime());
                validateNoOverlap(
                        request.getRequesterId(),
                        request.getDesiredWorkDate(),
                        request.getRequesterAssignment().getId(),
                        desStart,
                        desEnd,
                        messages.get("com.thworld.scheduling_service/error.conflicting_shift_swap_date")
                );
            }

            request.setTargetAssignment(targetAssignment);
        }

        request.setTargetId(accepterId);
        request.setStatus(ShiftSwapStatus.ACCEPTED);
        //request.setTargetApprovedStatus(ApproveStatus.APPROVED);
        //request.setManagerApprovedStatus(ApproveStatus.WAIT_FOR_APPROVE);
        request.setAcceptedAt(LocalDateTime.now());

        ShiftSwapRequest acceptedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapAcceptedEvent.builder()
                        .requestId(acceptedReq.getId())
                        .requesterId(acceptedReq.getRequesterId())
                        .targetId(acceptedReq.getTargetId())
                        .branchId(branchId)
                        .swapType(acceptedReq.getSwapType().getId())
                        .requesterShiftId(requesterAssignment.getShiftId())
                        .requesterWorkDate(requesterAssignment.getWorkDate())
                        .desiredShiftId(acceptedReq.getDesiredShiftId())
                        .desiredWorkDate(acceptedReq.getDesiredWorkDate())
                        .build()
        );
    }

    @Override
    @Transactional
    public void cancel(UUID requestId, Integer version, UUID staffId) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", requestId)));

        checkVersion(request, version);

        if (!request.getRequesterId().equals(staffId)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.only_requester_can_cancel"));
        }

        if (request.getStatus() != ShiftSwapStatus.OPEN && request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.cannot_cancel_current_status"));
        }

        request.setStatus(ShiftSwapStatus.CANCELLED);
        //request.setTargetApprovedStatus(ApproveStatus.CANCEL);
        shiftSwapRequestRepository.save(request);
    }

    @Override
    @Transactional
    public void approve(UUID requestId, Integer version, UUID managerId, String approvedBy) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", requestId)));

        checkVersion(request, version);

        if (request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.must_be_accepted_to_approve"));
        }

        ScheduleAssignment requesterAssignment = request.getRequesterAssignment();
        if (requesterAssignment == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requester_assignment_missing"));
        }

        if (request.getSwapType() == ShiftSwapType.GIVE) {
            requesterAssignment.setStaffId(request.getTargetId());
            scheduleAssignmentRepository.save(requesterAssignment);
        } else if (request.getSwapType() == ShiftSwapType.SWAP) {
            ScheduleAssignment targetAssignment = request.getTargetAssignment();
            if (targetAssignment == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.target_assignment_missing"));
            }

            // Swap staff IDs
            requesterAssignment.setStaffId(request.getTargetId());
            targetAssignment.setStaffId(request.getRequesterId());

            scheduleAssignmentRepository.save(requesterAssignment);
            scheduleAssignmentRepository.save(targetAssignment);
        }

        request.setStatus(ShiftSwapStatus.APPROVED);
        //request.setManagerApprovedStatus(ApproveStatus.APPROVED);
        request.setApprovedBy(approvedBy);
        request.setApprovedAt(LocalDateTime.now());

        ShiftSwapRequest approvedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapApprovedEvent.builder()
                        .requestId(approvedReq.getId())
                        .requesterId(approvedReq.getRequesterId())
                        .targetId(approvedReq.getTargetId())
                        .managerId(managerId)
                        .swapType(approvedReq.getSwapType().getId())
                        .requesterShiftId(requesterAssignment.getShiftId())
                        .requesterWorkDate(requesterAssignment.getWorkDate())
                        .desiredShiftId(approvedReq.getDesiredShiftId())
                        .desiredWorkDate(approvedReq.getDesiredWorkDate())
                        .build()
        );
    }

    @Override
    @Transactional
    public void reject(UUID requestId, Integer version, UUID managerId, String rejectedBy) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", requestId)));

        checkVersion(request, version);

        if (request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.must_be_accepted_to_reject"));
        }

        request.setStatus(ShiftSwapStatus.REJECTED);
        //request.setManagerApprovedStatus(ApproveStatus.REJECTED);
        request.setApprovedBy(rejectedBy);
        request.setApprovedAt(LocalDateTime.now(ZoneId.systemDefault()));

        ShiftSwapRequest rejectedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapRejectedEvent.builder()
                        .requestId(rejectedReq.getId())
                        .requesterId(rejectedReq.getRequesterId())
                        .targetId(rejectedReq.getTargetId())
                        .managerId(managerId)
                        .swapType(rejectedReq.getSwapType().getId())
                        .requesterShiftId(rejectedReq.getRequesterAssignment().getShiftId())
                        .requesterWorkDate(rejectedReq.getRequesterAssignment().getWorkDate())
                        .desiredShiftId(rejectedReq.getDesiredShiftId())
                        .desiredWorkDate(rejectedReq.getDesiredWorkDate())
                        .build()
        );
    }

    @Override
    @Transactional
    public void delete(UUID requestId, Integer version) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_swap_request_not_found", requestId)));

        checkVersion(request, version);

        if (request.getStatus() != ShiftSwapStatus.OPEN && request.getStatus() != ShiftSwapStatus.CANCELLED) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.can_only_delete_open_or_cancelled"));
        }
        shiftSwapRequestRepository.delete(request);
    }

    private void checkVersion(ShiftSwapRequest request, Integer version) {
        if (version == null || !Objects.equals(request.getVersion(), version)) {
            throw new SchedulingException(
                    HttpStatus.CONFLICT,
                    "CONFLICT_VERSION",
                    messages.get("com.thworld.scheduling_service/error.shift_swap_request_version_conflict")
            );
        }
    }


    private LocalTime toLocalTime(com.thworld.grpc.optional.OptionalLocalTime time) {
        return (time == null || time.getValue().isEmpty()) ? null : LocalTime.parse(time.getValue());
    }

    private boolean isOverlapping(LocalTime start1, LocalTime end1, LocalTime start2, LocalTime end2) {
        if (start1 == null || end1 == null || start2 == null || end2 == null) {
            return false;
        }
        if (end1.isBefore(start1)) {
            if (end2.isBefore(start2)) {
                return true;
            }
            return start2.isBefore(end1) || end2.isAfter(start1);
        }
        if (end2.isBefore(start2)) {
            return start1.isBefore(end2) || end1.isAfter(start2);
        }
        return start1.isBefore(end2) && start2.isBefore(end1);
    }

    private void validateNoOverlap(
            UUID staffId, LocalDate workDate, UUID excludeAssignmentId,
            LocalTime newStart, LocalTime newEnd, String errorMessage
    ) {
        List<ScheduleAssignment> assignments = scheduleAssignmentRepository
                .findByStaffIdAndIdNotAndWorkDate(staffId, excludeAssignmentId, workDate);
        for (ScheduleAssignment sa : assignments) {
            /*if (sa.getId().equals(excludeAssignmentId)) {
                continue;
            }*/
            com.thworld.grpc.entity.v1.Shift existingShift = commonGrpcService.getShiftById(sa.getShiftId());
            if (existingShift != null && existingShift.hasStartTime() && existingShift.hasEndTime()) {
                LocalTime existStart = toLocalTime(existingShift.getStartTime());
                LocalTime existEnd = toLocalTime(existingShift.getEndTime());
                if (isOverlapping(newStart, newEnd, existStart, existEnd)) {
                    throw new SchedulingException(errorMessage + " (" + existingShift.getCode() + " [" + existStart + " - " + existEnd + "])");
                }
            }
        }
    }
}
