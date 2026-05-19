package com.thworld.scheduling_service.dto.schedule;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduleAssignmentResponse {
    private UUID id;
    private UUID scheduleId;
    private LocalDate workDate;
    private UUID staffId;
    private UUID shiftId;
    private UUID zoneId;
    private LocalTime actualStart;
    private LocalTime actualEnd;
    private Boolean autoAssigned;
    private String notes;
    private String publishedStatus;
    private String createdBy;
    private LocalDateTime createdAt;
    private String modifiedBy;
    private LocalDateTime modifiedAt;
}

