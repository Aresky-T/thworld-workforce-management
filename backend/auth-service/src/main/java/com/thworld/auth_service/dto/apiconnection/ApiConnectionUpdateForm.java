package com.thworld.auth_service.dto.apiconnection;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ApiConnectionUpdateForm {
    private String service;
    private String controller;
    private String endpoint;
    private String accessLevel;
    private String method;
    private String activeStatus;
    private String description;
}
