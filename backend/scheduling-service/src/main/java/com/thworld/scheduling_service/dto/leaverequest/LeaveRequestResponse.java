package com.thworld.scheduling_service.dto.leaverequest;

import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveRequestResponse {
    private UUID id;
    private UUID staffId;
    private String leaveType;
    private String leaveKind;
    private LocalDate startDate;
    private LocalDate endDate;
    private UUID shiftId;
    private LocalDate shiftDate;
    private String reason;
    private String status;
    private String approvedBy;
    private String approvedAt;
    private String createdBy;
    private String createdAt;
    private String modifiedBy;
    private String modifiedAt;

    public static LeaveRequestResponse fromEntity(LeaveRequest leaveRequest) {
        return leaveRequest == null ? null
                : LeaveRequestResponse.builder()
                .id(leaveRequest.getId())
                .staffId(leaveRequest.getStaffId())
                .leaveType(leaveRequest.getLeaveType().getId())
                .leaveKind(leaveRequest.getLeaveKind().getId())
                .startDate(leaveRequest.getStartDate())
                .endDate(leaveRequest.getEndDate())
                .shiftId(leaveRequest.getShiftId())
                .shiftDate(leaveRequest.getShiftDate())
                .reason(leaveRequest.getReason())
                .status(leaveRequest.getApproveStatus().getId())
                .approvedBy(leaveRequest.getApprovedBy())
                .approvedAt(DateUtils.formatDateTime(leaveRequest.getApprovedAt()))
                .createdBy(leaveRequest.getCreatedBy())
                .createdAt(DateUtils.formatDateTime(leaveRequest.getCreatedAt()))
                .modifiedBy(leaveRequest.getModifiedBy())
                .modifiedAt(DateUtils.formatDateTime(leaveRequest.getModifiedAt()))
                .build();
    }
}
