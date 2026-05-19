package com.thworld.common_service.dto.position;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SingleSkillAddingForm {
    private String positionCode;
    private String skillCode;
    private Boolean mandatory;
}
