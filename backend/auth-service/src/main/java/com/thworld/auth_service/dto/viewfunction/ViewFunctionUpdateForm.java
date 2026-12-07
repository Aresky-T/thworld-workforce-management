package com.thworld.auth_service.dto.viewfunction;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
public class ViewFunctionUpdateForm {
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String routePath;
    private String accessLevel;
    private String status;
    private String description;
    private UUID parentId;
    private UUID portalId;
    private String icon;
    private Integer sortOrder;
    private String funcType;
}

