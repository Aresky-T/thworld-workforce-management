package com.thworld.auth_service.dto.auth;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class UpdatePasswordForm {
    private String currentPassword;
    private String newPassword;
    private String confirmPassword;
}
