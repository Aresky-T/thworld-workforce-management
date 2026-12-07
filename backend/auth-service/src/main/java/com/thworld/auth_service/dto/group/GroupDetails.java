package com.thworld.auth_service.dto.group;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.RoleApiPermission;
import com.thworld.auth_service.entity.RoleViewFuncPermission;
import com.thworld.auth_service.entity.UserGroupMapping;
import com.thworld.auth_service.util.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupDetails {
    private String id;
    private String code;
    private String name;
    private String description;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private boolean fullAccessApi;
    private boolean fullAccessView;
    private boolean enableStaffQueries;
    private List<UserInfo> users;
    private List<GroupApiPermission> permissionTrees;
    private List<GroupViewFuncPermission> viewFuncPermissionTrees;
    //private List<ApiConnectionInfo> apiConnections;
    private List<ViewFunctionInfo> viewFunctions;

    public static GroupDetails toDTO(Group group) {
        return GroupDetails.builder()
                .id(group.getId().toString())
                .code(group.getCode())
                .name(group.getName())
                .description(group.getDescription())
                .status(group.getStatus().getId())
                .createdAt(DateUtils.formatDateTime(group.getCreatedAt()))
                .createdBy(group.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(group.getModifiedAt()))
                .modifiedBy(group.getModifiedBy())
                .fullAccessApi(group.getFullAccessApi())
                .fullAccessView(group.getFullAccessView())
                .enableStaffQueries(group.getEnableStaffQueries())
                .users(group.getUserGroupMappings() != null
                    ? group.getUserGroupMappings().stream().map(UserInfo::fromEntity).toList()
                    : List.of())
                /*.apiConnections(group.getRoleApiPermissions() != null
                    ? group.getRoleApiPermissions().stream().map(ApiConnectionInfo::fromEntity).toList()
                    : List.of())*/
                .viewFunctions(group.getRoleViewFuncPermissions() != null
                    ? group.getRoleViewFuncPermissions().stream().map(ViewFunctionInfo::fromEntity).toList()
                    : List.of())
                .build();
    }

    public static GroupDetails toDTO(Group group, List<GroupApiPermission> apiPermissions) {
        return GroupDetails.builder()
                .id(group.getId().toString())
                .code(group.getCode())
                .name(group.getName())
                .description(group.getDescription())
                .status(group.getStatus().getId())
                .createdAt(DateUtils.formatDateTime(group.getCreatedAt()))
                .createdBy(group.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(group.getModifiedAt()))
                .modifiedBy(group.getModifiedBy())
                .fullAccessApi(group.getFullAccessApi())
                .fullAccessView(group.getFullAccessView())
                .enableStaffQueries(group.getEnableStaffQueries())
                .users(group.getUserGroupMappings() != null
                    ? group.getUserGroupMappings().stream().map(UserInfo::fromEntity).toList()
                    : List.of())
                .permissionTrees(apiPermissions)
                .viewFunctions(group.getRoleViewFuncPermissions() != null
                    ? group.getRoleViewFuncPermissions().stream().map(ViewFunctionInfo::fromEntity).toList()
                    : List.of())
                .build();
    }

    public static GroupDetails toDTO(
            Group group, List<GroupApiPermission> apiPermissions, List<GroupViewFuncPermission> viewFuncPermissions
    ) {
        return GroupDetails.builder()
                .id(group.getId().toString())
                .code(group.getCode())
                .name(group.getName())
                .description(group.getDescription())
                .status(group.getStatus().getId())
                .createdAt(DateUtils.formatDateTime(group.getCreatedAt()))
                .createdBy(group.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(group.getModifiedAt()))
                .modifiedBy(group.getModifiedBy())
                .fullAccessApi(group.getFullAccessApi())
                .fullAccessView(group.getFullAccessView())
                .enableStaffQueries(group.getEnableStaffQueries())
                .users(group.getUserGroupMappings() != null
                        ? group.getUserGroupMappings().stream()
                            .map(UserInfo::fromEntity)
                            .filter(Objects::nonNull)
                            .sorted(Comparator.comparing(
                                u -> u.getUsername() != null ? u.getUsername().toLowerCase() : ""
                            ))
                            .toList()
                        : List.of())
                .permissionTrees(apiPermissions)
                .viewFuncPermissionTrees(viewFuncPermissions)
                .viewFunctions(group.getRoleViewFuncPermissions() != null
                        ? group.getRoleViewFuncPermissions().stream().map(ViewFunctionInfo::fromEntity).toList()
                        : List.of())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserInfo {
        private String id;
        private String username;
        private String fullName;
        private String email;
        private String phone;
        private String avatarUrl;
        private String status;

        public static UserInfo fromEntity(UserGroupMapping userGroupMapping) {
            if (userGroupMapping == null || userGroupMapping.getUser() == null) {
                return null;
            }

            var user = userGroupMapping.getUser();
            return UserInfo.builder()
                    .id(user.getId().toString())
                    .username(user.getUsername())
                    .fullName(user.getFullName())
                    .email(user.getEmail())
                    .phone(user.getPhone())
                    .avatarUrl(user.getAvatarUrl())
                    .status(user.getStatus().getId())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ApiConnectionInfo {
        private String id;
        private String endpoint;
        private String accessLevel;
        private String method;
        private String description;

        public static ApiConnectionInfo fromEntity(RoleApiPermission roleApiPermission) {
            if (roleApiPermission == null || roleApiPermission.getApiConnection() == null) {
                return null;
            }

            var apiConnection = roleApiPermission.getApiConnection();
            return ApiConnectionInfo.builder()
                    .id(apiConnection.getId().toString())
                    .endpoint(apiConnection.getEndpoint())
                    .accessLevel(apiConnection.getAccessLevel().getId())
                    .method(apiConnection.getMethod() != null ? apiConnection.getMethod().getId() : null)
                    .description(apiConnection.getDescription())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ViewFunctionInfo {
        private String id;
        private String code;
        private String nameVi;
        private String nameEn;
        private String routePath;
        private String status;
        private String description;

        public static ViewFunctionInfo fromEntity(RoleViewFuncPermission roleViewFuncPermission) {
            if (roleViewFuncPermission == null || roleViewFuncPermission.getViewFunction() == null) {
                return null;
            }

            var wfFunction = roleViewFuncPermission.getViewFunction();
            return ViewFunctionInfo.builder()
                    .id(wfFunction.getId().toString())
                    .code(wfFunction.getCode())
                    .nameVi(wfFunction.getNameVi())
                    .nameEn(wfFunction.getNameEn())
                    .routePath(wfFunction.getRoutePath())
                    .status(wfFunction.getStatus().getId())
                    .description(wfFunction.getDescription())
                    .build();
        }
    }
}

