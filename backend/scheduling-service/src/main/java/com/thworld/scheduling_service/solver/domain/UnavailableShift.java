package com.thworld.scheduling_service.solver.domain;

import com.thworld.scheduling_service.enumerate.LeaveKind;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UnavailableShift {
    private UUID staffId;
    private UUID shiftId;
    private Shift shift;
    private LeaveKind leaveKind;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDate shiftDate;

    public LocalDateTime getStartTime() {
        switch (getLeaveKind()) {
            case SHIFT -> {
                if (shift == null || shift.getStartTime() == null) {
                    throw new IllegalStateException("Shift or Shift start time is null for SHIFT leave.");
                }
                if (shiftDate == null) {
                    throw new IllegalStateException("Shift date is null for SHIFT leave.");
                }
                return LocalDateTime.of(shiftDate, shift.getStartTime());
            }
            case DAILY -> {
                if (startDate == null) {
                    throw new IllegalStateException("Start date is null for DAILY leave.");
                }
                return LocalDateTime.of(startDate, LocalTime.MIN);
            }
            default -> {
                return null;
            }
        }
    }

    public LocalDateTime getEndTime() {
        LocalDateTime startTime = getStartTime();
        LocalDateTime endTime = switch (getLeaveKind()) {
            case SHIFT -> {
                if (shift == null || shift.getEndTime() == null) {
                    throw new IllegalStateException("Shift or Shift end time is null for SHIFT leave.");
                }
                if (shiftDate == null) {
                    throw new IllegalStateException("Shift date is null for SHIFT leave.");
                }
                yield LocalDateTime.of(shiftDate, shift.getEndTime());
            }
            case DAILY -> {
                if (endDate == null) {
                    throw new IllegalStateException("End date is null for DAILY leave.");
                }
                yield LocalDateTime.of(endDate, LocalTime.MAX);
            }
            default -> {
                yield null;
            }
        };
        return endTime.isBefore(startTime) ? endTime.plusDays(1) : endTime;
    }
}
