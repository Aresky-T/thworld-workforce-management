package com.thworld.scheduling_service.service.desiredshift;

import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface DesiredShiftService {
    DesiredShift findById(UUID uuid);

    List<DesiredShift> findAll();

    DesiredShift create(DesiredShiftCreateForm request, UUID userId);

    void delete(UUID uuid);

    void approve(DesiredShift desiredShift, String approvedBy);

    void reject(DesiredShift desiredShift, String rejectedBy);

    List<DesiredShift> findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus);

    List<DesiredShift> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd);
}
