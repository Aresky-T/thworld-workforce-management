package com.thworld.common_service.dto.branch;

import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class BranchCreateForm {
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

    @NotNull(message = "Required level")
    private String level;

    private String locationId;

    public static Branch toEntity(BranchCreateForm form) {
        return Branch.builder()
                .code(form.getCode())
                .name(form.getName())
                .level(BranchLevel.fromId(form.getLevel()))
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
