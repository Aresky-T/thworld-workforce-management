package com.thworld.common_service.dto.skill;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SkillUpdateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    private String description;
    private String status;
}
