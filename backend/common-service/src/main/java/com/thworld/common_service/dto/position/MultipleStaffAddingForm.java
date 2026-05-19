package com.thworld.common_service.dto.position;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class MultipleStaffAddingForm {
    @NotNull(message = "Required position code")
    private String positionCode;

    @NotNull(message = "Required staff code list")
    private List<String> staffCodes;
}
