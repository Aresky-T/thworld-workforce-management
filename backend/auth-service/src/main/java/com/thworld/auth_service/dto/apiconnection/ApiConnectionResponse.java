package com.thworld.auth_service.dto.apiconnection;

import com.thworld.auth_service.entity.ApiConnection;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiConnectionResponse {
    private String id;
    private String endpoint;
    private String accessLevel;
    private String method;

    public static ApiConnectionResponse toDTO(ApiConnection apiConnection) {
        return ApiConnectionResponse.builder()
                .id(apiConnection.getId().toString())
                .endpoint(apiConnection.getEndpoint())
                .accessLevel(apiConnection.getAccessLevel().getId())
                .method(apiConnection.getMethod() != null ? apiConnection.getMethod().getId() : null)
                .build();
    }
}
