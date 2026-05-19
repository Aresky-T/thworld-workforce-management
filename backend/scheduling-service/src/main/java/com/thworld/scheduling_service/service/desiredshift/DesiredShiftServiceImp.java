package com.thworld.scheduling_service.service.desiredshift;

import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.DesiredShiftRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class DesiredShiftServiceImp implements DesiredShiftService {

    private final CommonGrpcService commonGrpcService;
    private final DesiredShiftRepository desiredShiftRepository;

    @Override
    public DesiredShift findById(UUID requestId) {
        return desiredShiftRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException("Invalid request id!"));
    }

    @Override
    public List<DesiredShift> findAll() {
        return desiredShiftRepository.findAll();
    }

    @Override
    public DesiredShift create(DesiredShiftCreateForm request, UUID userId) {
        var staff = commonGrpcService.getStaffByAccountId(userId, false, false, false);
        if (staff == null) {
            throw new SchedulingException("Staff info not found for user!");
        }
        UUID staffId = UUID.fromString(staff.getId().getValue());
        UUID staffBranchId = (staff.hasBranchId() && staff.getBranchId().hasValue())
                ? UUID.fromString(staff.getBranchId().getValue().getValue())
                : null;

        var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
        if (shift == null) {
            throw new SchedulingException("Shift not found with code: " + request.getShiftCode());
        }
        UUID shiftId = UUID.fromString(shift.getId().getValue());
        UUID shiftBranchId = (shift.hasBranchId() && shift.getBranchId().hasValue())
                ? UUID.fromString(shift.getBranchId().getValue().getValue())
                : null;

        DesiredShift desiredShift = DesiredShift.builder()
                .branchId(Optional.ofNullable(shiftBranchId).orElse(staffBranchId))
                .staffId(staffId)
                .shiftId(shiftId)
                .workDate(request.getWorkDate())
                .reason(request.getReason())
                .approveStatus(ApproveStatus.WAITFORAPPROVE)
                .build();

        return desiredShiftRepository.save(desiredShift);
    }

    @Override
    public void delete(UUID requestId) {
        DesiredShift desiredShift = findById(requestId);
        if (desiredShift.getApproveStatus() == ApproveStatus.WAITFORAPPROVE) {
            throw new SchedulingException("Unable to delete pending approve request!");
        }
        desiredShiftRepository.delete(desiredShift);
    }

    @Override
    public void approve(DesiredShift desiredShift, String approvedBy) {
        if (!ApproveStatus.WAITFORAPPROVE.equals(desiredShift.getApproveStatus())) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        desiredShift.setApproveStatus(ApproveStatus.APPROVED);
        desiredShift.setApprovedBy(approvedBy);
        desiredShift.setApprovedAt(LocalDateTime.now());
        desiredShiftRepository.save(desiredShift);
    }

    @Override
    public void reject(DesiredShift desiredShift, String rejectedBy) {
        if (!ApproveStatus.WAITFORAPPROVE.equals(desiredShift.getApproveStatus())) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        desiredShift.setApproveStatus(ApproveStatus.REJECTED);
        desiredShift.setApprovedBy(rejectedBy);
        desiredShift.setApprovedAt(LocalDateTime.now());
        desiredShiftRepository.save(desiredShift);
    }

    @Override
    public List<DesiredShift> findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return desiredShiftRepository.findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
                branchId, weekStart, weekEnd, approveStatus);
    }

    @Override
    public List<DesiredShift> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd) {
        return desiredShiftRepository.findAllByBranchIdAndWorkDateBetween(branchId, weekStart, weekEnd);
    }
}
