package com.thworld.auth_service.dto.user;

import lombok.Data;

@Data
public class UserFilter {
    String username;
    String email;
    String branchCode;
}
