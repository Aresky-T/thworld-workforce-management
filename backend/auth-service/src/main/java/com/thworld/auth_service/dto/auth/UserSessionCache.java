package com.thworld.auth_service.dto.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSessionCache {
    private UUID id;
    private String username;
    private String email;
    private String role;
    private String ipAddress;
    private String userAgent;
}
