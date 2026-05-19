package com.thworld.common_service.dto.staffskill;

import com.thworld.common_service.entity.StaffSkill;
import com.thworld.common_service.enumerate.Proficiency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class StaffSkillCreateForm {
    @NotNull(message = "Required staff")
    private String staffId;

    @NotNull(message = "Required skill")
    private String skillId;

    @NotNull(message = "Required proficiency")
    @NotBlank(message = "Proficiency cannot be blank!")
    private String proficiency;

    public static StaffSkill toEntity(StaffSkillCreateForm form) {
        return StaffSkill.builder()
                .proficiency(Proficiency.fromId(form.getProficiency()))
                .build();
    }
}
