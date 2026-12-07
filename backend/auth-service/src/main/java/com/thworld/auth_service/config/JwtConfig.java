package com.thworld.auth_service.config;

import com.thworld.auth_service.util.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.charset.StandardCharsets;

@Configuration
@RequiredArgsConstructor
public class JwtConfig {
    private static final int MIN_HS512_KEY_BYTES = 64;
    /** Property key for JWT header configuration. */
    public static final String JWT_HEADER = "com.aresky.jwt.header";

    /** Property key for JWT prefix configuration. */
    public static final String JWT_PREFIX = "com.aresky.jwt.prefix";

    /** Property key for JWT expiration configuration. */
    public static final String JWT_EXPIRATION = "com.aresky.jwt.expiration";

    /** Property key for JWT secret configuration. */
    public static final String JWT_SECRET = "com.aresky.jwt.secret";

    /** Default HTTP header name for JWT tokens. */
    public static final String DEFAULT_HEADER = "Authorization";

    /** Default prefix for JWT token values. */
    public static final String DEFAULT_PREFIX = "Bearer ";

    /** Default expiration time for JWT tokens in milliseconds (24 hours). */
    public static final Long DEFAULT_EXPIRATION = 86400000L; // 24 hours in milliseconds

    /** Default secret key for signing JWT tokens (should be changed in production). */
    public static final String DEFAULT_SECRET = "defaultSecretKeyForDevelopmentPurposesOnlyChangeInProduction";

    @Value("${auth.jwt.secret}")
    private String secret;

    @Value("${auth.jwt.expiration}")
    private Long expiration;

    @Bean
    public JwtUtils jwtUtils() {
        validateSecret(secret);
        return JwtUtils.builder().withExpiration(expiration).withSecret(secret).build();
    }

    private void validateSecret(String secretValue) {
        if (secretValue == null || secretValue.isBlank() || DEFAULT_SECRET.equals(secretValue)) {
            throw new IllegalStateException("JWT secret must be configured and must not use the default placeholder.");
        }
        if (secretValue.getBytes(StandardCharsets.UTF_8).length < MIN_HS512_KEY_BYTES) {
            throw new IllegalStateException("JWT secret must be at least 64 bytes (512 bits) for HS512.");
        }
    }
}
