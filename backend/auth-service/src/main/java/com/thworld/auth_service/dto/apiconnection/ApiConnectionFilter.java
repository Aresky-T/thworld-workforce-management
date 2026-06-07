package com.thworld.auth_service.dto.apiconnection;

import lombok.Data;

@Data
public class ApiConnectionFilter {
    private String service;
    private String controller;
    private String endpoint;
    private String accessLevel;
    private String method;
    private String activeStatus;
}
