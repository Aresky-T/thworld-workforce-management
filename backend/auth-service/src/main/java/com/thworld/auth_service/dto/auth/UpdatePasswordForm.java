package com.thworld.auth_service.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class UpdatePasswordForm {
    @NotBlank(message = "Mật khẩu hiện tại không được để trống")
    @Size(min = 8, max = 72, message = "Mật khẩu phải từ 8 đến 72 ký tự")
    private String currentPassword;
    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Size(min = 8, max = 72, message = "Mật khẩu mới phải từ 8 đến 72 ký tự")
    private String newPassword;
    @NotBlank(message = "Mật khẩu xác nhận không được để trống")
    @Size(min = 8, max = 72, message = "Mật khẩu xác nhận phải từ 8 đến 72 ký tự")
    private String confirmPassword;
}
