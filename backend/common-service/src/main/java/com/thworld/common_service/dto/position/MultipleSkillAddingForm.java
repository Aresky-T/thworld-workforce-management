package com.thworld.common_service.dto.position;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
public class MultipleSkillAddingForm {
    @NotNull(message = "Required positionCode!")
    private String positionCode;

    @NotNull(message = "Required skills!")
    @NotEmpty(message = "Skill list cannot be empty!")
    private List<SkillRequest> skills;

    @Data
    @NoArgsConstructor
    public static class SkillRequest {
        private String skillCode;
        private Boolean mandatory;
    }
}
