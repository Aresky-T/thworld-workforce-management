package com.thworld.scheduling_service.dto.schedule;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduleAssignmentCreateForm {
    @NotNull(message = "Schedule ID is required")
    private UUID scheduleId;

    @NotNull(message = "Work date is required")
    private LocalDate workDate;

    @NotNull(message = "Staff ID is required")
    private UUID staffId;

    @NotNull(message = "Shift ID is required")
    private UUID shiftId;

    @NotNull(message = "Zone ID is required")
    private UUID zoneId;

    private LocalTime actualStart;
    private LocalTime actualEnd;

    private Boolean isAutoAssigned;

    private String notes;
}
