package com.thworld.common_service.dto.staffskill;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StaffSkillBatchRequest {

    @NotNull(message = "Required staffCode!")
    private String staffCode;

    @NotEmpty(message = "Skill code list cannot be empty!")
    private List<String> skillCodes;
}
