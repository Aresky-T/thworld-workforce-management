package com.thworld.auth_service.dto.viewfunction;

import com.thworld.auth_service.entity.ViewFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ViewFunctionResponse {
    private String id;
    private String code;
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String routePath;
    private String accessLevel;
    private String status;
    private String portalCode;
    private String icon;
    private Integer sortOrder;
    private String funcType;

    public static ViewFunctionResponse toDTO(ViewFunction viewFunction) {
        if (viewFunction == null) return null;
        return ViewFunctionResponse.builder()
                .id(viewFunction.getId() != null ? viewFunction.getId().toString() : null)
                .code(viewFunction.getCode())
                .nameVi(viewFunction.getNameVi())
                .nameEn(viewFunction.getNameEn())
                .titleVi(viewFunction.getTitleVi())
                .titleEn(viewFunction.getTitleEn())
                .routePath(viewFunction.getRoutePath())
                .accessLevel(viewFunction.getAccessLevel() != null ? viewFunction.getAccessLevel().getId() : null)
                .status(viewFunction.getStatus() != null ? viewFunction.getStatus().getId() : null)
                .portalCode(viewFunction.getPortal() != null ? viewFunction.getPortal().getCode() : null)
                .icon(viewFunction.getIcon())
                .sortOrder(viewFunction.getSortOrder())
                .funcType(viewFunction.getFuncType() != null ? viewFunction.getFuncType().getId() : null)
                .build();
    }
}

