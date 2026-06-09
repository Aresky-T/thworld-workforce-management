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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShiftSwapRequestServiceImpl implements ShiftSwapRequestService {

    private final ShiftSwapRequestRepository shiftSwapRequestRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    private final CommonGrpcService commonGrpcService;
    private final RedisEventPublisher redisEventPublisher;

    @Override
    public Page<ShiftSwapRequest> findByBranchId(
            UUID branchId, LocalDate startDate, LocalDate endDate, ShiftSwapStatus status, Pageable pageable) {
        return shiftSwapRequestRepository
                .findByBranchIdWithFilter(branchId, startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX), status, pageable);
    }

    @Override
    public Page<ShiftSwapRequest> findOpenByBranch(
            UUID branchId, LocalDate startDate, LocalDate endDate, UUID excludeStaffId, Pageable pageable) {
        return shiftSwapRequestRepository.findByBranchIdWithoutRequesterId(
                branchId, excludeStaffId, startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX), ShiftSwapStatus.OPEN, pageable);
    }

    @Override
    public Page<ShiftSwapRequest> findByStaffId(
            UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable) {
        ShiftSwapType swapType = GeneralResources.isNullOrEmpty(filter.getSwapType())
                ? ShiftSwapType.fromId(filter.getSwapType()) : null;
        ShiftSwapStatus status = GeneralResources.isNullOrEmpty(filter.getStatus())
                ? ShiftSwapStatus.fromId(filter.getStatus()) : null;

        return shiftSwapRequestRepository
                .findByRequesterIdWithFilter(staffId, startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX), swapType, status, pageable);
    }

    @Override
    public Page<ShiftSwapRequest> findAcceptedByStaffId(
            UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable) {
        ShiftSwapType swapType = GeneralResources.isNullOrEmpty(filter.getSwapType())
                ? ShiftSwapType.fromId(filter.getSwapType()) : null;
        ShiftSwapStatus status = GeneralResources.isNullOrEmpty(filter.getStatus())
                ? ShiftSwapStatus.fromId(filter.getStatus()) : null;

        return shiftSwapRequestRepository
                .findByTargetIdWithFilter(staffId, startDate.atStartOfDay(), endDate.atTime(LocalTime.MAX), swapType, status, pageable);
    }

    @Override
    public ShiftSwapRequest findById(UUID id) {
        return shiftSwapRequestRepository.findById(id)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + id));
    }

    @Override
    @Transactional
    public ShiftSwapRequest create(UUID branchId, UUID staffId, ShiftSwapCreateForm form) {
        ScheduleAssignment requesterSchedule = scheduleAssignmentRepository.findById(form.getRequesterAssignmentId())
                .orElseThrow(() -> new SchedulingException("Requester assignment not found!"));

        // Validate that the assignment belongs to the requesting branch
        if (!requesterSchedule.getSchedule().getBranchId().equals(branchId)) {
            throw new SchedulingException("Requester schedule does not belong to the specified branch!");
        }

        // Validate that the assignment belongs to the requesting staff
        if (!requesterSchedule.getStaffId().equals(staffId)) {
            throw new SchedulingException("Assignment does not belong to requesting staff!");
        }

        // Check duplicate request for the same shifts in once day
        if (shiftSwapRequestRepository.existsByRequesterIdAndRequesterAssignmentIdAndStatusIn(
                staffId, requesterSchedule.getId(),
                List.of(ShiftSwapStatus.OPEN, ShiftSwapStatus.ACCEPTED, ShiftSwapStatus.APPROVED))) {
            throw new SchedulingException("Request already exists!");
        }

        // Check if the shift assignment is in the past
        if (!DateUtils.isInRange(requesterSchedule.getWorkDate(), form.getStartDate(), form.getEndDate())) {
            throw new SchedulingException("Requester schedule start date not in date range!");
        }

        if (requesterSchedule.getWorkDate().isBefore(LocalDate.now())) {
            throw new SchedulingException("Cannot swap or give away a shift that has already passed!");
        }

        // Check swap type
        ShiftSwapType swapType = ShiftSwapType.fromId(form.getSwapType());
        if (swapType == null) {
            throw new SchedulingException("Invalid swap type: " + form.getSwapType());
        }

        com.thworld.grpc.entity.v1.Shift requesterShift = commonGrpcService.getShiftById(requesterSchedule.getShiftId());
        LocalDateTime requesterShiftStart = requesterSchedule.getWorkDate()
                .atTime(LocalTime.parse(requesterShift.getStartTime().getValue()));

        // Set default expiry for new request
        LocalDateTime defaultExpiry = requesterShiftStart.minusHours(2);

        // For SWAP, desiredShiftId and desiredWorkDate are required
        if (swapType == ShiftSwapType.SWAP) {
            if (form.getDesiredShiftId() == null || form.getDesiredWorkDate() == null) {
                throw new SchedulingException("Desired shift and work date are required for SWAP type!");
            }

            if (form.getDesiredShiftId().equals(requesterSchedule.getShiftId())
                    && form.getDesiredWorkDate().equals(requesterSchedule.getWorkDate())) {
                throw new SchedulingException("Desired shift cannot be the same as the shift to swap or give!");
            }

            if (form.getDesiredWorkDate().isBefore(LocalDate.now())) {
                throw new SchedulingException("Desired work date cannot be in the past!");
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
                        "You already have a conflicting shift scheduled on the desired date"
                );

                LocalDateTime desiredShiftStart = form.getDesiredWorkDate()
                        .atTime(LocalTime.parse(desiredShift.getStartTime().getValue()));
                if (desiredShiftStart.isBefore(requesterShiftStart)) {
                    defaultExpiry = desiredShiftStart.minusHours(2);
                }
            }
        }

        if (!LocalDateTime.now().isBefore(defaultExpiry)) {
            throw new SchedulingException("Not enough time to process swap request before the shift starts!");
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
                .targetApprovedStatus(ApproveStatus.WAITFORAPPROVE)
                .managerApprovedStatus(ApproveStatus.WAITFORAPPROVE)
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
    public void accept(UUID requestId, UUID accepterId) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + requestId));

        if (request.getStatus() != ShiftSwapStatus.OPEN) {
            throw new SchedulingException("Request is not in OPEN status, cannot accept");
        }

        if (request.getRequesterId().equals(accepterId)) {
            throw new SchedulingException("Cannot accept your own request");
        }

        // Verify Position Compatibility
        com.thworld.grpc.entity.v1.Staff accepter = commonGrpcService.getStaffById(accepterId, true, false, false);
        com.thworld.grpc.entity.v1.Staff requester = commonGrpcService.getStaffById(request.getRequesterId(), true, false, false);
        if (accepter == null) {
            throw new SchedulingException("Accepter staff information not found!");
        }
        if (requester == null) {
            throw new SchedulingException("Requester staff information not found!");
        }
        var accepterBranch = accepter.getBranchId().hasValue() ? accepter.getBranchId().getValue() : null;
        var requesterBranch = requester.getBranchId().hasValue() ? requester.getBranchId().getValue() : null;
        if (accepterBranch == null || requesterBranch == null || !accepterBranch.getValue().equals(requesterBranch.getValue())) {
            throw new SchedulingException("Accepter branch must match Requester branch");
        }
        UUID branchId = UUID.fromString(accepterBranch.getValue());

        if (accepter.hasPosition() && requester.hasPosition()) {
            String accepterPosCode = accepter.getPosition().getCode();
            String requesterPosCode = requester.getPosition().getCode();
            if (!accepterPosCode.equals(requesterPosCode)) {
                throw new SchedulingException("Your position (" + accepter.getPosition().getName()
                        + ") does not match the requester's position (" + requester.getPosition().getName() + "), cannot accept!");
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
                    "You already have a conflicting shift scheduled on the requester's shift date"
            );
        }

        // For SWAP: find B's assignment that matches the desired shift
        if (request.getSwapType() == ShiftSwapType.SWAP) {
            ScheduleAssignment targetAssignment = scheduleAssignmentRepository
                    .findByStaffIdAndShiftIdAndWorkDate(accepterId, request.getDesiredShiftId(), request.getDesiredWorkDate())
                    .orElseThrow(() -> new SchedulingException("You don't have the required shift to swap"));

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
                        "Requester has a conflicting shift scheduled on the swap date"
                );
            }

            request.setTargetAssignment(targetAssignment);
        }

        request.setTargetId(accepterId);
        request.setStatus(ShiftSwapStatus.ACCEPTED);
        request.setTargetApprovedStatus(ApproveStatus.APPROVED);
        request.setRespondedAt(LocalDateTime.now());

        ShiftSwapRequest acceptedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapAcceptedEvent.builder()
                        .requestId(acceptedReq.getId())
                        .branchId(branchId)
                        .requesterId(requestId)
                        .targetId(accepterId)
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
    public void cancel(UUID requestId, UUID staffId) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + requestId));

        if (!request.getRequesterId().equals(staffId)) {
            throw new SchedulingException("Only the requester can cancel this request");
        }

        if (request.getStatus() != ShiftSwapStatus.OPEN && request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException("Request cannot be cancelled in its current status");
        }

        request.setStatus(ShiftSwapStatus.CANCELLED);
        request.setTargetApprovedStatus(ApproveStatus.CANCEL);
        shiftSwapRequestRepository.save(request);
    }

    @Override
    @Transactional
    public void approve(UUID requestId, UUID managerId, String approvedBy) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + requestId));

        if (request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException("Request must be in ACCEPTED status to approve");
        }

        ScheduleAssignment requesterAssignment = request.getRequesterAssignment();
        if (requesterAssignment == null) {
            throw new SchedulingException("Requester assignment is missing, cannot approve");
        }

        if (request.getSwapType() == ShiftSwapType.GIVE) {
            requesterAssignment.setStaffId(request.getTargetId());
            scheduleAssignmentRepository.save(requesterAssignment);
        } else if (request.getSwapType() == ShiftSwapType.SWAP) {
            ScheduleAssignment targetAssignment = request.getTargetAssignment();
            if (targetAssignment == null) {
                throw new SchedulingException("Target assignment is missing for SWAP type, cannot approve");
            }

            // Swap staff IDs
            requesterAssignment.setStaffId(request.getTargetId());
            targetAssignment.setStaffId(request.getRequesterId());

            scheduleAssignmentRepository.save(requesterAssignment);
            scheduleAssignmentRepository.save(targetAssignment);
        }

        request.setStatus(ShiftSwapStatus.APPROVED);
        request.setManagerApprovedStatus(ApproveStatus.APPROVED);
        request.setApprovedBy(approvedBy);
        request.setApprovedAt(LocalDateTime.now());

        ShiftSwapRequest approvedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapApprovedEvent.builder()
                        .requestId(approvedReq.getId())
                        .requesterId(requestId)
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
    public void reject(UUID requestId, UUID managerId, String rejectedBy) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + requestId));

        if (request.getStatus() != ShiftSwapStatus.ACCEPTED) {
            throw new SchedulingException("Request must be in ACCEPTED status to reject");
        }

        request.setStatus(ShiftSwapStatus.REJECTED);
        request.setManagerApprovedStatus(ApproveStatus.REJECTED);
        request.setApprovedBy(rejectedBy);
        request.setApprovedAt(LocalDateTime.now());

        ShiftSwapRequest rejectedReq = shiftSwapRequestRepository.save(request);
        redisEventPublisher.publish(
                ShiftSwapRejectedEvent.builder()
                        .requestId(rejectedReq.getId())
                        .requesterId(requestId)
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
    public void delete(UUID requestId) {
        ShiftSwapRequest request = shiftSwapRequestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new SchedulingException("Shift swap request not found: " + requestId));
        if (request.getStatus() != ShiftSwapStatus.OPEN && request.getStatus() != ShiftSwapStatus.CANCELLED) {
            throw new SchedulingException("Can only delete requests in OPEN or CANCELLED status");
        }
        shiftSwapRequestRepository.deleteById(requestId);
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
