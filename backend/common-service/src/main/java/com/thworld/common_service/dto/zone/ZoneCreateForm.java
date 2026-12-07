package com.thworld.common_service.dto.zone;

import com.thworld.common_service.entity.Zone;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ZoneCreateForm {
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

    @NotNull(message = "Required branch")
    private String branchId;

    private String parentId;

    private Integer capacity;

    private String description;

    public static Zone toEntity(ZoneCreateForm form) {
        return Zone.builder()
                .code(form.getCode())
                .name(form.getName())
                .capacity(form.getCapacity())
                .description(form.getDescription())
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
