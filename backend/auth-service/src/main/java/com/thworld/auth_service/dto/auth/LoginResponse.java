package com.thworld.auth_service.dto.auth;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.thworld.auth_service.enumerate.AuthAction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {
    private AuthAction nextAction;
    private String accessToken;
    private String username;
    private String activeRole;

    @JsonIgnore
    private String refreshToken;

    @JsonIgnore
    private String firstLoginToken;

    private LocalDateTime expiresAt;
    private List<RoleInfo> roles;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleInfo {
        private String code;
        private String name;
    }
}
