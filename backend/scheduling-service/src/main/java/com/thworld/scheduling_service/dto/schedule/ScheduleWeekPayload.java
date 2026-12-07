package com.thworld.scheduling_service.dto.schedule;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleWeekPayload {
    private String scheduleId;
    private String weekStart;  // ISO yyyy-MM-dd
    private String weekEnd;    // ISO yyyy-MM-dd
}
