package com.thworld.common_service.dto.shift;

import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftResponse {
    private String id;
    private String code;
    private String name;
    private LocalTime startTime;
    private LocalTime endTime;
    private BigDecimal durationHours;
    private String shiftType;
    private Integer breakMinutes;
    private String branchId;
    private String branchName;
    private String colorCode;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static ShiftResponse toDTO(Shift shift) {
        return ShiftResponse.builder()
                .id(shift.getId().toString())
                .code(shift.getCode())
                .name(shift.getName())
                .startTime(shift.getStartTime())
                .endTime(shift.getEndTime())
                .durationHours(shift.getDurationHours())
                .shiftType(shift.getShiftType() != null ? shift.getShiftType().getId() : null)
                .breakMinutes(shift.getBreakMinutes())
                .branchId(shift.getBranch() != null ? shift.getBranch().getId().toString() : null)
                .branchName(shift.getBranch() != null ? shift.getBranch().getName() : null)
                .colorCode(shift.getColorCode())
                .status(shift.getStatus() != null ? shift.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(shift.getCreatedAt()))
                .createdBy(shift.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(shift.getModifiedAt()))
                .modifiedBy(shift.getModifiedBy())
                .build();
    }
}
