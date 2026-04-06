package com.thworld.common_service.dto.request.user;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class UserUpdateForm {
    private String fullName;
    private String phone;
    private String avatarUrl;
    private String branchCode;
}
