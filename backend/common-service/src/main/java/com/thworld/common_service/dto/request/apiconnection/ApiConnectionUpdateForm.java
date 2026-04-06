package com.thworld.common_service.dto.request.apiconnection;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ApiConnectionUpdateForm {
    private String endpoint;
    private String accessLevel;
    private String method;
    private String description;
}
