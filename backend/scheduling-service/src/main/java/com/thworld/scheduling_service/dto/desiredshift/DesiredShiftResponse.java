package com.thworld.scheduling_service.dto.desiredshift;

import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DesiredShiftResponse {
    private String id;
    private String branchId;
    private String staffId;
    private String shiftId;
    private LocalDate workDate;
    private String reason;
    private String approveStatus;
    private String approvedBy;
    private String approvedAt;
    private String createdBy;
    private String createdAt;
    private String modifiedBy;
    private String modifiedAt;

    public static DesiredShiftResponse fromEntity(DesiredShift desiredShift) {
        return desiredShift == null ? null : DesiredShiftResponse.builder()
                .id(desiredShift.getId().toString())
                .branchId(desiredShift.getBranchId().toString())
                .staffId(desiredShift.getStaffId().toString())
                .shiftId(desiredShift.getShiftId().toString())
                .workDate(desiredShift.getWorkDate())
                .reason(desiredShift.getReason())
                .approveStatus(desiredShift.getApproveStatus().getId())
                .approvedBy(desiredShift.getApprovedBy())
                .approvedAt(DateUtils.formatDateTime(desiredShift.getApprovedAt()))
                .createdBy(desiredShift.getCreatedBy())
                .createdAt(DateUtils.formatDateTime(desiredShift.getCreatedAt()))
                .modifiedBy(desiredShift.getModifiedBy())
                .modifiedAt(DateUtils.formatDateTime(desiredShift.getModifiedAt()))
                .build();
    }
}
