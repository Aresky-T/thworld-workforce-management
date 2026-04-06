package com.thworld.common_service.dto.request.userbranch;

import lombok.Data;

@Data
public class UserBranchFilter {
    private String code;
    private String name;
    private String level;
    private String status;
}
