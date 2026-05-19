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
public class SkillResponse {
    private String id;
    private String code;
    private String name;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static SkillResponse toDTO(Skill skill) {
        return SkillResponse.builder()
                .id(skill.getId().toString())
                .code(skill.getCode())
                .name(skill.getName())
                .status(skill.getStatus() != null ? skill.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(skill.getCreatedAt()))
                .createdBy(skill.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(skill.getModifiedAt()))
                .modifiedBy(skill.getModifiedBy())
                .build();
    }
}
