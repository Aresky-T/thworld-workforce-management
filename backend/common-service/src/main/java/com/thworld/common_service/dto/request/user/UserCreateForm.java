package com.thworld.common_service.dto.request.user;

import com.thworld.common_service.entity.User;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserCreateForm {
    @NotNull(message = "Required username")
    @NotBlank(message = "Username cannot be blank!")
    private String username;

    @NotNull(message = "Required email")
    private String email;

    @NotNull(message = "Required password")
    private String password;

    private String fullName;
    private String phone;
    private String avatarUrl;
    private String branchCode;

    public static User toEntity(UserCreateForm userCreateForm) {
        return User.builder()
                .username(userCreateForm.getUsername())
                .email(userCreateForm.getEmail())
                .fullName(userCreateForm.getFullName())
                .phone(userCreateForm.getPhone())
                .avatarUrl(userCreateForm.getAvatarUrl())
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
