package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class StaffScheduleUpdatedEventDto {
    private UUID staffId;
    private UUID branchId;
    private UUID managerId;
    private UUID scheduleId;
    private String scheduleName;
    private LocalDate weekStart;
    private LocalDate weekEnd;
}
