package com.thworld.scheduling_service.dto.schedule;

import com.thworld.scheduling_service.entity.Schedule;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduleResponse {
    private UUID id;
    private UUID branchId;
    private String scheduleName;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private Integer hardScore;
    private Integer softScore;
    private String algorithmUsed;
    private Long generationTimeMs;
    private Integer version;
    private String publishedStatus;
    private LocalDateTime publishedAt;
    private String publishedBy;
    private String createdBy;
    private LocalDateTime createdAt;
    private String modifiedBy;
    private LocalDateTime modifiedAt;

    public static ScheduleResponse fromEntity(Schedule schedule) {
        if (schedule == null) return null;
        return ScheduleResponse.builder()
                .id(schedule.getId())
                .branchId(schedule.getBranchId())
                .scheduleName(schedule.getScheduleName())
                .weekStart(schedule.getWeekStart())
                .weekEnd(schedule.getWeekEnd())
                .hardScore(schedule.getHardScore())
                .softScore(schedule.getSoftScore())
                .algorithmUsed(schedule.getAlgorithmUsed())
                .generationTimeMs(schedule.getGenerationTimeMs())
                .version(schedule.getVersion())
                .publishedAt(schedule.getPublishedAt())
                .publishedBy(schedule.getPublishedBy())
                .createdAt(schedule.getCreatedAt())
                .modifiedAt(schedule.getModifiedAt())
                .createdBy(schedule.getCreatedBy())
                .modifiedBy(schedule.getModifiedBy())
                .build();
    }
}


