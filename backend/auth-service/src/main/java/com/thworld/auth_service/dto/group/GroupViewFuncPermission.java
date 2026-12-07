package com.thworld.auth_service.dto.group;

import com.thworld.auth_service.entity.ViewFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupViewFuncPermission {
    private String id;
    private String code;
    private String nameVi;
    private String nameEn;
    private String parentId;
    private String funcType;
    private String routePath;
    private String icon;
    private Integer sortOrder;
    private String accessLevel;
    private String portalId;
    private String portalCode;
    private String portalNameVi;
    private String portalNameEn;
    private String portalIcon;
    private boolean isMapped;

    public static GroupViewFuncPermission of(ViewFunction vf, boolean isMapped) {
        return GroupViewFuncPermission.builder()
                .id(vf.getId() != null ? vf.getId().toString() : null)
                .code(vf.getCode())
                .nameVi(vf.getNameVi())
                .nameEn(vf.getNameEn())
                .parentId(vf.getParent() != null ? vf.getParent().getId().toString() : null)
                .funcType(vf.getFuncType() != null ? vf.getFuncType().getId() : null)
                .routePath(vf.getRoutePath())
                .icon(vf.getIcon())
                .sortOrder(vf.getSortOrder())
                .accessLevel(vf.getAccessLevel() != null ? vf.getAccessLevel().getId() : null)
                .portalId(vf.getPortal() != null ? vf.getPortal().getId().toString() : null)
                .portalCode(vf.getPortal() != null ? vf.getPortal().getCode() : null)
                .portalNameVi(vf.getPortal() != null ? vf.getPortal().getNameVi() : null)
                .portalNameEn(vf.getPortal() != null ? vf.getPortal().getNameEn() : null)
                .portalIcon(vf.getPortal() != null ? vf.getPortal().getIcon() : null)
                .isMapped(isMapped)
                .build();
    }
}
