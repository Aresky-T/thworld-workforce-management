package com.thworld.auth_service.dto.viewfunction;

import lombok.Data;

import java.util.UUID;

@Data
public class ViewFunctionFilter {
    private String code;
    private String nameVi;
    private String nameEn;
    private String routePath;
    private String status;
    private String accessLevel;
    private UUID portalId;
    private String funcType;
    private UUID parentId;
}

