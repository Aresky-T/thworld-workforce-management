package com.thworld.scheduling_service.solver.domain;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DesiredShift {
    private UUID staffId;
    private UUID shiftId;
    private Shift shift;
    private LocalDate workDate;
    private LocalDate scheduleWeek;
    private Integer priority;

    public LocalDateTime getStartTime() {
        if (workDate == null) {
            throw new IllegalStateException("Work date is null for desired shift");
        }
        if (shift == null || shift.getStartTime() == null) {
            throw new IllegalStateException("Shift start is null for desired shift");
        }
        return LocalDateTime.of(workDate, shift.getStartTime());
    }

    public LocalDateTime getEndTime() {
        if (workDate == null) {
            throw new IllegalStateException("Work date is null for desired shift");
        }
        if (shift == null || shift.getEndTime() == null) {
            throw new IllegalStateException("Shift end is null for desired shift");
        }
        LocalDateTime startTime = getStartTime();
        LocalDateTime endTime = LocalDateTime.of(workDate, shift.getEndTime());
        return endTime.isBefore(startTime) ? endTime.plusDays(1) : endTime;
    }
}
