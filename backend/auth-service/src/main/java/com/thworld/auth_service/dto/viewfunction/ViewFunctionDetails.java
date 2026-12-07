package com.thworld.auth_service.dto.viewfunction;

import com.thworld.auth_service.entity.RoleViewFuncPermission;
import com.thworld.auth_service.entity.ViewFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ViewFunctionDetails {
    private String id;
    private String code;
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String routePath;
    private String accessLevel;
    private String status;
    private String description;
    private String parentId;
    private String portalId;
    private String portalCode;
    private String icon;
    private Integer sortOrder;
    private String funcType;
    private List<GroupInfo> groups;

    public static ViewFunctionDetails toDTO(ViewFunction viewFunction) {
        if (viewFunction == null) return null;
        return ViewFunctionDetails.builder()
                .id(viewFunction.getId() != null ? viewFunction.getId().toString() : null)
                .code(viewFunction.getCode())
                .nameVi(viewFunction.getNameVi())
                .nameEn(viewFunction.getNameEn())
                .titleVi(viewFunction.getTitleVi())
                .titleEn(viewFunction.getTitleEn())
                .routePath(viewFunction.getRoutePath())
                .accessLevel(viewFunction.getAccessLevel() != null ? viewFunction.getAccessLevel().getId() : null)
                .status(viewFunction.getStatus() != null ? viewFunction.getStatus().getId() : null)
                .description(viewFunction.getDescription())
                .parentId(viewFunction.getParent() != null && viewFunction.getParent().getId() != null ? viewFunction.getParent().getId().toString() : null)
                .portalId(viewFunction.getPortal() != null && viewFunction.getPortal().getId() != null ? viewFunction.getPortal().getId().toString() : null)
                .portalCode(viewFunction.getPortal() != null ? viewFunction.getPortal().getCode() : null)
                .icon(viewFunction.getIcon())
                .sortOrder(viewFunction.getSortOrder())
                .funcType(viewFunction.getFuncType() != null ? viewFunction.getFuncType().getId() : null)
                .groups(viewFunction.getRoleViewFuncPermissions() != null
                    ? viewFunction.getRoleViewFuncPermissions().stream().map(GroupInfo::fromEntity).toList()
                    : List.of())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupInfo {
        private String id;
        private String code;
        private String name;
        private String status;

        public static GroupInfo fromEntity(RoleViewFuncPermission roleViewFuncPermission) {
            if (roleViewFuncPermission == null || roleViewFuncPermission.getGroup() == null) {
                return null;
            }

            var group = roleViewFuncPermission.getGroup();
            return GroupInfo.builder()
                    .id(group.getId().toString())
                    .code(group.getCode())
                    .name(group.getName())
                    .status(group.getStatus().getId())
                    .build();
        }
    }
}

