package com.thworld.common_service.dto.staffskill;

import com.thworld.common_service.entity.StaffSkill;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffSkillResponse {
    private String id;
    private String staffId;
    private String staffName;
    private String skillId;
    private String skillName;
    private String skillCode;
    private String proficiency;

    public static StaffSkillResponse toDTO(StaffSkill staffSkill) {
        return StaffSkillResponse.builder()
                .id(staffSkill.getId().toString())
                .staffId(staffSkill.getStaff() != null ? staffSkill.getStaff().getId().toString() : null)
                .staffName(staffSkill.getStaff() != null ? staffSkill.getStaff().getFullName() : null)
                .skillId(staffSkill.getSkill() != null ? staffSkill.getSkill().getId().toString() : null)
                .skillName(staffSkill.getSkill() != null ? staffSkill.getSkill().getName() : null)
                .skillCode(staffSkill.getSkill() != null ? staffSkill.getSkill().getCode() : null)
                .proficiency(staffSkill.getProficiency() != null ? staffSkill.getProficiency().getId() : null)
                .build();
    }
}
