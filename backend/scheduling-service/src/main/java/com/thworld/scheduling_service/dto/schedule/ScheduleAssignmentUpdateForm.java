package com.thworld.scheduling_service.dto.schedule;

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
public class ScheduleAssignmentUpdateForm {
    private UUID scheduleId;
    private LocalDate workDate;
    private UUID staffId;
    private UUID shiftId;
    private UUID zoneId;
    private LocalTime actualStart;
    private LocalTime actualEnd;
    private Boolean isAutoAssigned;
    private String notes;
    private String publishedStatus;
}
