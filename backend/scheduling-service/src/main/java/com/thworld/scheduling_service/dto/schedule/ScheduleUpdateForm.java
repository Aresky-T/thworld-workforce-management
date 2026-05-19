package com.thworld.scheduling_service.dto.schedule;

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
public class ScheduleUpdateForm {
    private UUID branchId;
    private String scheduleName;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private Integer hardScore;
    private Integer softScore;
    private Integer totalScore;
    private String algorithmUsed;
    private Long generationTimeMs;
    private String publishedStatus;
}
