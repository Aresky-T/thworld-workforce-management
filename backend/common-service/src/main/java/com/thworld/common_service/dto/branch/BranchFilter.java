package com.thworld.common_service.dto.branch;

import lombok.Data;

@Data
public class BranchFilter {
    private String code;
    private String name;
    private String level;
    private String status;
    private String locationId;
}
