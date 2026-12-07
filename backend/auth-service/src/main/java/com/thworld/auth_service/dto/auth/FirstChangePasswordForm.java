package com.thworld.auth_service.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.hibernate.validator.constraints.Length;

@Data
public class FirstChangePasswordForm {
    @NotNull(message = "Username required.")
    private String username;

    @NotNull(message = "Yêu cầu nhập mật khẩu mới!")
    @NotBlank(message = "Mật khẩu mới không được để trống!")
    @Size(min = 8, max = 72, message = "Mật khẩu mới phải từ 8 đến 72 ký tự")
    private String newPassword;

    @NotNull(message = "Yêu cầu nhập lại mật khẩu xác thực!")
    @NotBlank(message = "Mật khẩu xác thực không được để trống!")
    @Size(min = 8, max = 72, message = "Mật khẩu xác thực phải từ 8 đến 72 ký tự")
    private String confirmPassword;
}
