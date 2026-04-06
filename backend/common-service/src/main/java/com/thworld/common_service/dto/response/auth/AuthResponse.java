package com.thworld.common_service.dto.response.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String accessToken;
    private String tokenType;
    private Long expiresIn;
    private String username;
    private List<String> roles;
    private List<String> permissions;

    public static AuthResponse of(String accessToken, String username, List<String> roles, List<String> permissions, long expiresIn) {
        return AuthResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(expiresIn)
                .username(username)
                .roles(roles)
                .permissions(permissions)
                .build();
    }
}
