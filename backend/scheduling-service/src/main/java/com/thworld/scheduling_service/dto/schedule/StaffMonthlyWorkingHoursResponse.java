package com.thworld.scheduling_service.dto.schedule;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record StaffMonthlyWorkingHoursResponse(
        UUID staffId,
        int year,
        List<Integer> availableYears,
        List<MonthlyHoursItem> months,
        List<WeeklyHoursItem> quarterWeeks,
        List<WeeklyHoursItem> isoWeeks
) {
    public record MonthlyHoursItem(
            int month,
            BigDecimal totalHours,
            int shiftsCount
    ) {}

    public record WeeklyHoursItem(
            int index,        // 1..48 (quarterWeeks) or 1..52/53 (isoWeeks)
            int month,        // 1..12 (quarterWeeks) or month containing Thursday (isoWeeks)
            int weekInMonth,  // 1..4 (quarterWeeks) or 0 (isoWeeks)
            LocalDate startDate,
            LocalDate endDate,
            BigDecimal totalHours,
            int shiftsCount
    ) {}
}
