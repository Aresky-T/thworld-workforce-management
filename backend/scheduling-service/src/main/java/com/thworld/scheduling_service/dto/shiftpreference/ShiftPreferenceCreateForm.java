package com.thworld.scheduling_service.dto.shiftpreference;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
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
public class ShiftPreferenceCreateForm {
    @NotNull(message = "Staff ID is required")
    private UUID staffId;

    @NotNull(message = "Shift ID is required")
    private UUID shiftId;

    @NotNull(message = "Preference date is required")
    private LocalDate preferenceDate;

    private LocalDate scheduleWeek;

    @NotNull(message = "Priority is required")
    @Min(value = 1, message = "Priority must be >= 1")
    private Integer priority;
}
