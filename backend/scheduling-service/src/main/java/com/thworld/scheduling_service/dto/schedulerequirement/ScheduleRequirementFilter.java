package com.thworld.scheduling_service.dto.schedulerequirement;

import com.thworld.scheduling_service.enumerate.DayType;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
public class ScheduleRequirementFilter {
    private String code;
    private String name;
    private String type;
    private String branchId;
    private String zoneId;
    private String shiftId;
    private DayType dayType;
    private Integer minStaffCount;
    private LocalDate effectDateFrom;
    private LocalDate effectDateTo;
    private LocalDate expiryDateFrom;
    private LocalDate expiryDateTo;
}
