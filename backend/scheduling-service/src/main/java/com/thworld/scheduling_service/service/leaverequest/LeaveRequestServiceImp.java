package com.thworld.scheduling_service.service.leaverequest;

import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestCreateForm;
import com.thworld.scheduling_service.dto.leaverequest.LeaveRequestFilter;
import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.LeaveRequestRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import jakarta.validation.ValidationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeaveRequestServiceImp implements LeaveRequestService {

    private final CommonGrpcService commonGrpcService;
    private final LeaveRequestRepository leaveRequestRepository;

    @Override
    public LeaveRequest findById(UUID requestId) {
        return leaveRequestRepository.findById(requestId)
                .orElseThrow(() -> new SchedulingException("Leave request not found by id: " + requestId.toString()));
    }

    @Override
    public Page<LeaveRequest> findAll(LeaveRequestFilter filter, Pageable pageable) {
        return null;
    }

    @Override
    public List<LeaveRequest> findAllByBranchId(UUID branchId, LocalDate weekStart, LocalDate weekEnd) {
         return leaveRequestRepository.findAllByBranchId(branchId, weekStart, weekEnd);
    }

    @Transactional
    @Override
    public LeaveRequest create(UUID branchId, UUID staffId, LeaveRequestCreateForm request) {
        LeaveRequest leaveRequest = request.toEntity();

        if (!StringUtils.hasText(request.getShiftCode())) {
            throw new ValidationException("Invalid shift code!");
        }

        var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
        if (shift == null) {
            throw new SchedulingException("Shift info not found by code: " + request.getShiftCode());
        }

        UUID shiftId = UUID.fromString(shift.getId().getValue());
        UUID shiftBranchId = shift.hasBranchId()
                ? UUID.fromString(shift.getBranchId().getValue().getValue())
                : null;

        if (!branchId.equals(shiftBranchId)) {
            throw new SchedulingException("Branch mismatch between staff and shift");
        }

        leaveRequest.setShiftId(shiftId);
        leaveRequest.setBranchId(branchId);
        leaveRequest.setStaffId(staffId);
        validateLeaveRequestBeforeSave(leaveRequest);
        leaveRequest.setApproveStatus(ApproveStatus.WAITFORAPPROVE);
        return leaveRequestRepository.save(leaveRequest);
    }

    @Override
    public void delete(UUID requestId) {
        LeaveRequest leaveRequest = findById(requestId);
        if (leaveRequest.getApproveStatus() == ApproveStatus.WAITFORAPPROVE) {
            throw new SchedulingException("Unable to delete pending request!");
        }
        leaveRequestRepository.delete(leaveRequest);
    }

    @Override
    public void approveRequest(String requestId, String approvedBy) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException("LeaveRequest not found with id: " + requestId));
        if (!leaveRequest.getApproveStatus().equals(ApproveStatus.WAITFORAPPROVE)) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        leaveRequest.setApproveStatus(ApproveStatus.APPROVED);
        leaveRequest.setApprovedBy(approvedBy);
        leaveRequest.setApprovedAt(LocalDateTime.now());
        leaveRequestRepository.save(leaveRequest);
    }

    @Override
    public void rejectRequest(String requestId, String approvedBy) {
        LeaveRequest leaveRequest = leaveRequestRepository.findById(UUID.fromString(requestId))
                .orElseThrow(() -> new SchedulingException("LeaveRequest not found with id: " + requestId));
        if (!leaveRequest.getApproveStatus().equals(ApproveStatus.WAITFORAPPROVE)) {
            throw new SchedulingException("Request can't be approved, status must be wait for approve!");
        }
        leaveRequest.setApproveStatus(ApproveStatus.REJECTED);
        leaveRequest.setApprovedBy(approvedBy);
        leaveRequest.setApprovedAt(LocalDateTime.now());
        leaveRequestRepository.save(leaveRequest);
    }

    @Override
    public List<LeaveRequest> findAllDailyRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return leaveRequestRepository.findAllDailyRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, approveStatus);
    }

    @Override
    public List<LeaveRequest> findAllShiftRequestByStaffIdInWeek(
            List<UUID> staffIds, LocalDate weekStart, LocalDate weekEnd, ApproveStatus approveStatus) {
        return leaveRequestRepository.findAllShiftRequestByStaffIdInWeek(staffIds, weekStart, weekEnd, approveStatus);
    }

    private void validateLeaveRequestBeforeSave(LeaveRequest leaveRequest) {
        if (leaveRequest == null) {
            throw new IllegalArgumentException("Leave request cannot be null");
        }

        if (leaveRequest.getStaffId() == null) {
            throw new IllegalArgumentException("Staff id cannot be null");
        }

        switch (leaveRequest.getLeaveKind()) {
            case DAILY -> {
                if (leaveRequest.getStartDate() == null) {
                    throw new IllegalArgumentException("Start date cannot be null");
                }
                if (leaveRequest.getEndDate() == null) {
                    throw new IllegalArgumentException("End date cannot be null");
                }
                if (leaveRequest.getEndDate().isBefore(leaveRequest.getStartDate())) {
                    throw new IllegalArgumentException("End date cannot be before start date");
                }
            }
            case SHIFT -> {
                if (leaveRequest.getShiftId() == null) {
                    throw new IllegalArgumentException("Shift id cannot be null");
                }
                if (leaveRequest.getShiftDate() == null) {
                    throw new IllegalArgumentException("Shift date cannot be null");
                }
                if (!commonGrpcService.existsShiftById(leaveRequest.getShiftId())) {
                    throw new IllegalArgumentException("Shift not found with id: " + leaveRequest.getShiftId());
                }
            }
            case null -> {
                throw new IllegalArgumentException("Leave kind cannot be null");
            }
            default -> {
                throw new IllegalArgumentException("Invalid leave kind");
            }
        }
    }
}
