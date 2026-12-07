package com.thworld.common_service.dto.skill;

import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SkillCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    @Size(max = 50, message = "Code must not exceed 50 characters")
    @Pattern(
            regexp = "^[a-zA-Z0-9_]+$",
            message = "Invalid format: only alphanumeric characters and underscores are allowed, without spaces."
    )
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    private String description;

    public static Skill toEntity(SkillCreateForm form) {
        return Skill.builder()
                .code(form.getCode())
                .name(form.getName())
                .status(ActiveStatus.ACTIVE)
                .description(form.getDescription())
                .build();
    }
}
