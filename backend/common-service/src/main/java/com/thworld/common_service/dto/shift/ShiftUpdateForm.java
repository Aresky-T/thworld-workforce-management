package com.thworld.common_service.dto.shift;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
@NoArgsConstructor
public class ShiftUpdateForm {
    private String name;
    private LocalTime startTime;
    private LocalTime endTime;
    private BigDecimal durationHours;
    private String shiftType;
    private Integer breakMinutes;
    private String branchId;
    private String colorCode;
    private String status;
}
