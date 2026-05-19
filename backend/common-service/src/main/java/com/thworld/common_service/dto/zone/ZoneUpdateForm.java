package com.thworld.common_service.dto.zone;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ZoneUpdateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required branch")
    private String branchId;

    private String parentId;
    private Integer capacity;
    private String description;
    private String status;
}
