package com.thworld.scheduling_service.service.desiredshift;

import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftCreateForm;
import com.thworld.scheduling_service.dto.desiredshift.DesiredShiftFilter;
import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface DesiredShiftService {
    DesiredShift findById(UUID uuid);

    List<DesiredShift> findAll();

    DesiredShift create(DesiredShiftCreateForm request, UUID userId);

    void delete(UUID uuid);

    void approve(DesiredShift desiredShift, UUID managerId, String approvedBy);

    void reject(DesiredShift desiredShift, UUID managerId, String rejectedBy);

    List<DesiredShift> findAllByBranchIdAndWorkDateBetweenAndApproveStatus(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus);

    List<DesiredShift> findAllByStaffIdAndWorkDateBetweenAndApproveStatus(
            UUID staffId, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus);

    List<DesiredShift> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd);

    Page<DesiredShift> findAllByStaffId(UUID staffId, DesiredShiftFilter filter, Pageable pageable);
}
