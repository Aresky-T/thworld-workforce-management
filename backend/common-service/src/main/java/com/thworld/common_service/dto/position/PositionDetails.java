package com.thworld.common_service.dto.position;

import com.thworld.common_service.entity.Position;
import com.thworld.common_service.entity.PositionSkill;
import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionDetails {
    private String id;
    private String code;
    private String name;
    private String description;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private List<SkillInfo> skills;

    public static PositionDetails toDTO(Position position) {
        List<SkillInfo> skillInfos = position.getPositionSkills()
                .stream().map(SkillInfo::fromEntity).toList();

        return PositionDetails.builder()
                .id(position.getId().toString())
                .code(position.getCode())
                .name(position.getName())
                .description(position.getDescription())
                .createdAt(DateUtils.formatDateTime(position.getCreatedAt()))
                .createdBy(position.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(position.getModifiedAt()))
                .modifiedBy(position.getModifiedBy())
                .skills(skillInfos)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SkillInfo {
        private String id;
        private String code;
        private String name;
        private String status;
        private boolean mandatory;

        public static SkillInfo fromEntity(PositionSkill positionSkill) {
            if (positionSkill == null) return null;
            Skill skill = positionSkill.getSkill();
            return SkillInfo.builder()
                    .id(skill.getId().toString())
                    .code(skill.getCode())
                    .name(skill.getName())
                    .status(skill.getStatus().getId())
                    .mandatory(positionSkill.getMandatory())
                    .build();
        }

        public static SkillInfo fromEntity(Skill skill) {
            if (skill == null) return null;
            return SkillInfo.builder()
                    .id(skill.getId().toString())
                    .code(skill.getCode())
                    .name(skill.getName())
                    .status(skill.getStatus().getId())
                    .build();
        }
    }
}
