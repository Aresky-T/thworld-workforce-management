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
    private String name;
    private String detailUrl;
    private String status;
    private String description;
    private List<GroupInfo> groups;

    public static ViewFunctionDetails toDTO(ViewFunction viewFunction) {
        return ViewFunctionDetails.builder()
                .id(viewFunction.getId().toString())
                .code(viewFunction.getCode())
                .name(viewFunction.getName())
                .detailUrl(viewFunction.getDetailUrl())
                .status(viewFunction.getStatus().getId())
                .description(viewFunction.getDescription())
                .groups(viewFunction.getRoleWfFuncPermissions() != null
                    ? viewFunction.getRoleWfFuncPermissions().stream().map(GroupInfo::fromEntity).toList()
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
