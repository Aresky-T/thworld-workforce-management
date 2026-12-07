package com.thworld.scheduling_service.dto.schedulerequirement;

import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.entity.ScheduleSkillRequirement;
import com.thworld.scheduling_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ScheduleRequirementResponse {
    private String id;
    private String code;
    private String name;
    private String type;
    private String branchId;
    private String zoneId;
    private String shiftId;
    private String positionId;
    private String dayType;
    private LocalDate specificDate;
    private Integer priority;
    private Integer minStaffCount;
    private LocalDate effectDate;
    private LocalDate expiryDate;
    private String activeStatus;
    private String description;
    private String createdBy;
    private String createdAt;
    private String modifiedBy;
    private String modifiedAt;
    private List<SkillRequirementInfo> skillRequirements;

    public static ScheduleRequirementResponse fromEntity(ScheduleRequirement requirement) {
        if (requirement == null)
            return null;
        List<SkillRequirementInfo> requirementInfos = requirement.getSkillRequirements() == null
                ? Collections.emptyList()
                : requirement.getSkillRequirements().stream()
                        .map(SkillRequirementInfo::fromEntity)
                        .toList();

        return ScheduleRequirementResponse.builder()
                .id(requirement.getId().toString())
                .code(requirement.getCode())
                .name(requirement.getName())
                .type(requirement.getType().getId())
                .branchId(requirement.getBranchId().toString())
                .zoneId(requirement.getZoneId() == null ? null : requirement.getZoneId().toString())
                .shiftId(requirement.getShiftId() == null ? null : requirement.getShiftId().toString())
                .positionId(requirement.getPositionId() == null ? null : requirement.getPositionId().toString())
                .dayType(requirement.getDayType() == null ? null : requirement.getDayType().getId())
                .specificDate(requirement.getSpecificDate())
                .priority(requirement.getPriority())
                .minStaffCount(requirement.getMinStaffCount())
                .effectDate(requirement.getEffectDate())
                .expiryDate(requirement.getExpiryDate())
                .activeStatus(requirement.getActiveStatus().getId())
                .description(requirement.getDescription())
                .createdBy(requirement.getCreatedBy())
                .createdAt(DateUtils.formatDateTime(requirement.getCreatedAt()))
                .modifiedBy(requirement.getModifiedBy())
                .modifiedAt(DateUtils.formatDateTime(requirement.getModifiedAt()))
                .skillRequirements(requirementInfos)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SkillRequirementInfo {
        private String skillId;
        private int minStaffCount;
        private Boolean mandatory;

        public static SkillRequirementInfo fromEntity(ScheduleSkillRequirement skillRequirement) {
            return SkillRequirementInfo.builder()
                    .skillId(skillRequirement.getSkillId().toString())
                    //.minStaffCount(skillRequirement.getMinStaffCount())
                    .mandatory(skillRequirement.getMandatory())
                    .build();
        }
    }
}
