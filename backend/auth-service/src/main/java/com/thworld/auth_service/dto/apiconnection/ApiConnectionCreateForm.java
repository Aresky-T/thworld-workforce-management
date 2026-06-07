package com.thworld.auth_service.dto.apiconnection;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.ApiAccessLevel;
import com.thworld.auth_service.enumerate.ApiMethod;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ApiConnectionCreateForm {
    @NotNull(message = "Required service")
    @NotBlank(message = "Service cannot be blank!")
    private String service;

    @NotNull(message = "Required controller")
    @NotBlank(message = "Controller cannot be blank!")
    private String controller;

    @NotNull(message = "Required endpoint")
    @NotBlank(message = "Endpoint cannot be blank!")
    private String endpoint;

    @NotNull(message = "Required access level")
    private String accessLevel;

    private String method;
    private String description;

    public static ApiConnection toEntity(ApiConnectionCreateForm form) {
        return ApiConnection.builder()
                .service(form.getService())
                .controller(form.getController())
                .endpoint(form.getEndpoint())
                .accessLevel(ApiAccessLevel.fromId(form.getAccessLevel()))
                .method(form.getMethod() != null ? ApiMethod.fromId(form.getMethod()) : null)
                .description(form.getDescription())
                .activeStatus(ActiveStatus.ACTIVE)
                .build();
    }
}
