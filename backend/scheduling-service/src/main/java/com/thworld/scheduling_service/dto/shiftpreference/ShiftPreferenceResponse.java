package com.thworld.scheduling_service.dto.shiftpreference;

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
public class ShiftPreferenceResponse {
    private UUID id;
    private UUID staffId;
    private UUID shiftId;
    private LocalDate preferenceDate;
    private LocalDate scheduleWeek;
    private Integer priority;
    private String reason;
    private String status;
    private String approvedBy;
    private LocalDate approvedAt;
    private String createdBy;
    private LocalDate createdAt;
    private String modifiedBy;
    private LocalDate modifiedAt;
}

