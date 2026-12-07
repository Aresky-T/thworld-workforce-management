package com.thworld.scheduling_service.service.shiftswap;

import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapCreateForm;
import com.thworld.scheduling_service.dto.shiftswap.ShiftSwapFilter;
import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.UUID;

public interface ShiftSwapRequestService {
    Page<ShiftSwapRequest> findByBranchId(UUID branchId, LocalDate startDate, LocalDate endDate, ShiftSwapStatus status, Pageable pageable);
    Page<ShiftSwapRequest> findOpenByBranch(UUID branchId, LocalDate startDate, LocalDate endDate, UUID excludeStaffId, Pageable pageable);
    Page<ShiftSwapRequest> findByStaffId(UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable);
    Page<ShiftSwapRequest> findAcceptedByStaffId(UUID staffId, LocalDate startDate, LocalDate endDate, ShiftSwapFilter filter, Pageable pageable);
    ShiftSwapRequest findById(UUID id);
    ShiftSwapRequest create(UUID branchId, UUID staffId, ShiftSwapCreateForm form);
    void accept(UUID requestId, Integer version, UUID staffId);
    void cancel(UUID requestId, Integer version, UUID staffId);
    void approve(UUID requestId, Integer version, UUID managerId, String approvedBy);
    void reject(UUID requestId, Integer version, UUID managerId, String rejectedBy);
    void delete(UUID requestId, Integer version);
}
