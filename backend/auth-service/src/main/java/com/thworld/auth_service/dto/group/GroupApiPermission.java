package com.thworld.auth_service.dto.group;

import com.thworld.auth_service.entity.ApiConnection;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupApiPermission {
    private String id;
    private String apiConnectionId;
    private String service;
    private String controller;
    private String endpoint;
    private String accessLevel;
    private String method;
    private String description;
    private boolean isMapped;

    public static GroupApiPermission of(ApiConnection apiConnection, boolean isMapped) {
        return GroupApiPermission.builder()
                .id(apiConnection.getId().toString())
                .service(apiConnection.getService())
                .controller(apiConnection.getController())
                .endpoint(apiConnection.getEndpoint())
                .method(apiConnection.getMethod() != null ? apiConnection.getMethod().getId() : null)
                .accessLevel(apiConnection.getAccessLevel().getId())
                .description(apiConnection.getDescription())
                .isMapped(isMapped)
                .build();
    }
}
