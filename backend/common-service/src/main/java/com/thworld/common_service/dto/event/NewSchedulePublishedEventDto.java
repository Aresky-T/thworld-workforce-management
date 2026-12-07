package com.thworld.common_service.dto.event;

import lombok.Data;

import java.util.Collection;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class NewSchedulePublishedEventDto {
    private UUID scheduleId;
    private UUID branchId;
    private UUID managerId;
    private Collection<UUID> staffIds;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private String scheduleName;
}
