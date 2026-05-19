package com.thworld.common_service.dto.skill;

import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SkillDetails {
    private String id;
    private String code;
    private String name;
    private String status;
    private String description;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static SkillDetails toDTO(Skill skill) {
        return SkillDetails.builder()
                .id(skill.getId().toString())
                .code(skill.getCode())
                .name(skill.getName())
                .status(skill.getStatus() != null ? skill.getStatus().getId() : null)
                .description(skill.getDescription())
                .createdAt(DateUtils.formatDateTime(skill.getCreatedAt()))
                .createdBy(skill.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(skill.getModifiedAt()))
                .modifiedBy(skill.getModifiedBy())
                .build();
    }
}
