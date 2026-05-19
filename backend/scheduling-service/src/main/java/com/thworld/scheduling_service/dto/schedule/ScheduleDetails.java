package com.thworld.scheduling_service.dto.schedule;

import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.RequirementType;
import com.thworld.scheduling_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleDetails {
    private String id;
    private String branchId;
    private String scheduleName;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private String status;
    private Integer version;
    private Integer hardScore;
    private Integer mediumScore;
    private Integer softScore;
    private String algorithmUsed;
    private Long generationTimeMs;
    private String note;
    private String publishedAt;
    private String publishedBy;
    private String createdBy;
    private String createdAt;
    private String modifiedBy;
    private String modifiedAt;
    private List<ScheduleAssignmentInfo> assignments;

    public static ScheduleDetails fromEntity(Schedule schedule) {
        if (schedule == null) return null;

        List<ScheduleAssignmentInfo> assignments = schedule.getAssignments()
                .stream().map(ScheduleAssignmentInfo::fromEntity)
                .toList();

        return ScheduleDetails.builder()
                .id(schedule.getId() == null ? null : schedule.getId().toString())
                .branchId(schedule.getBranchId().toString())
                .scheduleName(schedule.getScheduleName())
                .weekStart(schedule.getWeekStart())
                .weekEnd(schedule.getWeekEnd())
                .status(schedule.getStatus().getId())
                .version(schedule.getVersion())
                .hardScore(schedule.getHardScore())
                .mediumScore(schedule.getMediumScore())
                .softScore(schedule.getSoftScore())
                .algorithmUsed(schedule.getAlgorithmUsed())
                .generationTimeMs(schedule.getGenerationTimeMs())
                .note(schedule.getNote())
                .publishedBy(schedule.getPublishedBy())
                .publishedAt(DateUtils.formatDateTime(schedule.getPublishedAt()))
                .createdBy(schedule.getCreatedBy())
                .createdAt(DateUtils.formatDateTime(schedule.getCreatedAt()))
                .modifiedBy(schedule.getModifiedBy())
                .modifiedAt(DateUtils.formatDateTime(schedule.getModifiedAt()))
                .assignments(assignments)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScheduleAssignmentInfo {
        private String id;
        private LocalDate workDate;
        private String shiftId;
        private String zoneId;
        private String staffId;
        private LocalTime actualStart;
        private LocalTime actualEnd;
        private Boolean autoAssigned;
        private String notes;
        private ScheduleRequirementInfo requirement;

        public static ScheduleAssignmentInfo fromEntity(ScheduleAssignment assignment) {
            if (assignment == null) return null;
            return ScheduleAssignmentInfo.builder()
                    .id(assignment.getId().toString())
                    .workDate(assignment.getWorkDate())
                    .shiftId(assignment.getShiftId() == null ? null : assignment.getShiftId().toString())
                    .zoneId(assignment.getZoneId() == null ? null : assignment.getZoneId().toString())
                    .staffId(assignment.getStaffId() == null ? null : assignment.getStaffId().toString())
                    .actualStart(assignment.getActualStart())
                    .actualEnd(assignment.getActualEnd())
                    .autoAssigned(assignment.getAutoAssigned())
                    .notes(assignment.getNotes())
                    .requirement(ScheduleRequirementInfo.fromEntity(assignment.getRequirement()))
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScheduleRequirementInfo {
        private UUID id;
        private UUID zoneId;
        private UUID shiftId;
        private UUID positionId;
        private DayType dayType;
        private LocalDate specificDate;
        private Integer minStaffCount;
        private Integer priority;
        private RequirementType type;

        public static ScheduleRequirementInfo fromEntity(ScheduleRequirement requirement) {
            if (requirement == null) return null;
            return ScheduleRequirementInfo.builder()
                    .id(requirement.getId())
                    .zoneId(requirement.getZoneId())
                    .shiftId(requirement.getShiftId())
                    .positionId(requirement.getPositionId())
                    .dayType(requirement.getDayType())
                    .specificDate(requirement.getSpecificDate())
                    .minStaffCount(requirement.getMinStaffCount())
                    .priority(requirement.getPriority())
                    .type(requirement.getType())
                    .build();
        }
    }
}
