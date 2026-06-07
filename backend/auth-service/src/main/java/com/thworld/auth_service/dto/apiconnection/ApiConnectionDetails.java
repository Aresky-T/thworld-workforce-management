package com.thworld.auth_service.dto.apiconnection;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.entity.RoleApiPermission;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiConnectionDetails {
    private String id;
    private String service;
    private String controller;
    private String endpoint;
    private String accessLevel;
    private String method;
    private String description;
    private String activeStatus;
    private List<GroupInfo> groups;

    public static ApiConnectionDetails toDTO(ApiConnection apiConnection) {
        return ApiConnectionDetails.builder()
                .id(apiConnection.getId().toString())
                .service(apiConnection.getService())
                .controller(apiConnection.getController())
                .endpoint(apiConnection.getEndpoint())
                .accessLevel(apiConnection.getAccessLevel().getId())
                .method(apiConnection.getMethod() != null ? apiConnection.getMethod().getId() : null)
                .description(apiConnection.getDescription())
                .activeStatus(apiConnection.getActiveStatus().getId())
                .groups(apiConnection.getRoleApiPermissions() != null
                    ? apiConnection.getRoleApiPermissions().stream().map(GroupInfo::fromEntity).toList()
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

        public static GroupInfo fromEntity(RoleApiPermission roleApiPermission) {
            if (roleApiPermission == null || roleApiPermission.getGroup() == null) {
                return null;
            }

            var group = roleApiPermission.getGroup();
            return GroupInfo.builder()
                    .id(group.getId().toString())
                    .code(group.getCode())
                    .name(group.getName())
                    .status(group.getStatus().getId())
                    .build();
        }
    }
}
