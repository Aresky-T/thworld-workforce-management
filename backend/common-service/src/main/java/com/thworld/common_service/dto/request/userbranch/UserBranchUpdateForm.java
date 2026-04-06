package com.thworld.common_service.dto.request.userbranch;

import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class UserBranchUpdateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required level")
    private BranchLevel level;

    private ActiveStatus status;
    private UUID locationId;
}
