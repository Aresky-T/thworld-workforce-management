package com.thworld.common_service.dto.position;

import java.util.List;
import com.thworld.common_service.entity.Position;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class PositionCreateForm {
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

    @NotNull(message = "Required skills")
    private List<SkillForm> skills;

    public static Position toEntity(PositionCreateForm form) {
        return Position.builder()
                .code(form.getCode())
                .name(form.getName())
                .description(form.getDescription())
                .build();
    }

    @Data
    public static class SkillForm {
        @NotNull(message = "Required skill id")
        private String code;
        private Boolean mandatory;
    }
}
