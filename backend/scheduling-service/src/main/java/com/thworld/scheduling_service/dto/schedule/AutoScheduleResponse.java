package com.thworld.scheduling_service.dto.schedule;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutoScheduleResponse {
    private String scheduleId;

    // Status: "GENERATING", "SUCCESS", "PARTIAL", "FAILED"
    private String status;

    private String message;
}
