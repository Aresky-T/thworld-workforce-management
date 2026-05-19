package com.thworld.auth_service.dto.apiconnection;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.enumerate.ApiAccessLevel;
import com.thworld.auth_service.enumerate.ApiMethod;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ApiConnectionCreateForm {
    @NotNull(message = "Required endpoint")
    @NotBlank(message = "Endpoint cannot be blank!")
    private String endpoint;

    @NotNull(message = "Required access level")
    private String accessLevel;

    private String method;
    private String description;

    public static ApiConnection toEntity(ApiConnectionCreateForm form) {
        return ApiConnection.builder()
                .endpoint(form.getEndpoint())
                .accessLevel(ApiAccessLevel.fromId(form.getAccessLevel()))
                .method(form.getMethod() != null ? ApiMethod.fromId(form.getMethod()) : null)
                .description(form.getDescription())
                .build();
    }
}
