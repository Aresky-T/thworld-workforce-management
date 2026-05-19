package com.thworld.scheduling_service.dto.schedulerequirement;

import com.thworld.scheduling_service.entity.ScheduleSkillRequirement;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleRequirementDetails {
    private String id;
    private String code;
    private String name;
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
    private List<SkillRequirementInfo> skillRequirement;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SkillRequirementInfo {
        private String id;
        private String skillId;
        private boolean mandatory;

        public static SkillRequirementInfo fromEntity(ScheduleSkillRequirement entity) {
            return SkillRequirementInfo.builder()
                    .id(entity.getId().toString())
                    .skillId(entity.getSkillId().toString())
                    .mandatory(entity.getMandatory())
                    .build();
        }
    }
}
