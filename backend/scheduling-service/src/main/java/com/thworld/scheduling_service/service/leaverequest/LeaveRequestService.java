package com.thworld.scheduling_service.service.leaverequest;

import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestCreateForm;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestFilter;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestUpdateForm;
import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.service.ICrudService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface LeaveRequestService {
    LeaveRequest findById(UUID requestId);
    Page<LeaveRequest> findAll(LeaveRequestFilter filter, Pageable pageable);
    List<LeaveRequest> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd);
    LeaveRequest create(UUID branchId, UUID staffId, LeaveRequestCreateForm request);
    void delete(UUID requestId);

    void approveRequest(String requestId, String approvedBy);
    void rejectRequest(String requestId, String approvedBy);

    List<LeaveRequest> findAllDailyRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus);

    List<LeaveRequest> findAllShiftRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus);
}
