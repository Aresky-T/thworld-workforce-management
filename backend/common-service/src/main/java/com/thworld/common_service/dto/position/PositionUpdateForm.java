package com.thworld.common_service.dto.position;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionUpdateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    private String description;

    @NotNull(message = "Required skillIds")
    private List<SkillForm> skills;

    @Data
    public static class SkillForm {
        @NotNull(message = "Required skill id")
        private String code;
        private Boolean mandatory;
    }
}
