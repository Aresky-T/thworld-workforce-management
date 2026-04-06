package com.thworld.common_service.dto.response.group;

import com.thworld.common_service.entity.Group;
import com.thworld.common_service.entity.RoleApiPermission;
import com.thworld.common_service.entity.RoleWfFuncPermission;
import com.thworld.common_service.entity.UserGroupMapping;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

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
    private List<UserInfo> users;
    private List<ApiConnectionInfo> apiConnections;
    private List<WfFunctionInfo> wfFunctions;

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
                .users(group.getUserGroupMappings() != null
                    ? group.getUserGroupMappings().stream().map(UserInfo::fromEntity).toList()
                    : List.of())
                .apiConnections(group.getRoleApiPermissions() != null
                    ? group.getRoleApiPermissions().stream().map(ApiConnectionInfo::fromEntity).toList()
                    : List.of())
                .wfFunctions(group.getRoleWfFuncPermissions() != null
                    ? group.getRoleWfFuncPermissions().stream().map(WfFunctionInfo::fromEntity).toList()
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
    public static class WfFunctionInfo {
        private String id;
        private String code;
        private String name;
        private String detailUrl;
        private String status;
        private String description;

        public static WfFunctionInfo fromEntity(RoleWfFuncPermission roleWfFuncPermission) {
            if (roleWfFuncPermission == null || roleWfFuncPermission.getWfFunction() == null) {
                return null;
            }

            var wfFunction = roleWfFuncPermission.getWfFunction();
            return WfFunctionInfo.builder()
                    .id(wfFunction.getId().toString())
                    .code(wfFunction.getCode())
                    .name(wfFunction.getName())
                    .detailUrl(wfFunction.getDetailUrl())
                    .status(wfFunction.getStatus().getId())
                    .description(wfFunction.getDescription())
                    .build();
        }
    }
}
