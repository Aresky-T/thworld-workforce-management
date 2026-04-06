package com.thworld.common_service.dto.request.user;

import lombok.Data;

@Data
public class UserFilter {
    String username;
    String email;
    String branchCode;
}
