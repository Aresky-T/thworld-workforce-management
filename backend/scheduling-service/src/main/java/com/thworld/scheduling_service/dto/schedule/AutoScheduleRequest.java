package com.thworld.scheduling_service.dto.schedule;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutoScheduleRequest {

    @NotNull(message = "Branch ID is required")
    private UUID branchId;

    @NotNull(message = "Week start is required")
    private LocalDate weekStart;

    @NotNull(message = "Week end is required")
    private LocalDate weekEnd;

    @NotBlank(message = "Schedule name is required")
    private String scheduleName;

    private Set<LocalDate> holidays;

    /*@Builder.Default
    private Boolean respectPreferences = true;

    @Builder.Default
    private Boolean respectLeaveRequests = true;

    @Builder.Default
    private Boolean optimizeForTraffic = false;*/

    private List<UUID> excludedStaffIds;
}
