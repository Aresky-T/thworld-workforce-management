package com.thworld.common_service.dto.request.apiconnection;

import lombok.Data;

@Data
public class ApiConnectionFilter {
    private String endpoint;
    private String accessLevel;
    private String method;
}
