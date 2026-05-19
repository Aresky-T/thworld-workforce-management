package com.thworld.scheduling_service.dto.schedule;

import jakarta.validation.constraints.NotBlank;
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
public class ScheduleCreateForm {
    @NotNull(message = "Branch ID is required")
    private UUID branchId;

    @NotBlank(message = "Schedule name is required")
    private String scheduleName;

    @NotNull(message = "Week start is required")
    private LocalDate weekStart;

    @NotNull(message = "Week end is required")
    private LocalDate weekEnd;
}
