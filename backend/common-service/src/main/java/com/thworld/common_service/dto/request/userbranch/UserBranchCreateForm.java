package com.thworld.common_service.dto.request.userbranch;

import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
public class UserBranchCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required level")
    private BranchLevel level;

    private ActiveStatus status;
    private UUID locationId;

    public static UserBranch toEntity(UserBranchCreateForm form) {
        return UserBranch.builder()
                .code(form.getCode())
                .name(form.getName())
                .level(form.getLevel())
                .status(form.getStatus())
                .build();
    }
}
