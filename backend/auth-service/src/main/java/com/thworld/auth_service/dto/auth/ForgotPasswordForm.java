package com.thworld.auth_service.dto.auth;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class ForgotPasswordForm {
    @NotNull(message = "Email is required")
    @NotBlank(message = "Email cannot be blank")
    @Size(max = 254, message = "Email must not exceed 254 characters")
    @Email(message = "Invalid email format")
    @Pattern(
            regexp = "^[a-zA-Z0-9_+&*-]+(?:\\.[a-zA-Z0-9_+&*-]+)*@(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,7}",
            message = "Email không đúng định dạng"
    )
    private String email;
}
