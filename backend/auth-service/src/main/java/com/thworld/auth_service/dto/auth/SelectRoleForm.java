package com.thworld.auth_service.dto.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class SelectRoleForm {
    @NotBlank(message = "Vai trò không được để trống!")
    private String role;
}
