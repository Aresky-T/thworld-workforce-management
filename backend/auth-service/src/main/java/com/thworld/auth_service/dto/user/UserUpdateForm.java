package com.thworld.auth_service.dto.user;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class UserUpdateForm {
    private String fullName;
    private String phone;
    private String avatarUrl;
    private String status;
}
