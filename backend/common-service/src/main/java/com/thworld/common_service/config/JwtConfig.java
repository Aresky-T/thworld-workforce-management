package com.thworld.common_service.config;

import com.thworld.common_service.utils.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

@Configuration
@RequiredArgsConstructor
public class JwtConfig {
    public static final Long DEFAULT_EXPIRATION = 86400000L; // 24 hours in milliseconds
    public static final String DEFAULT_SECRET = "defaultSecretKeyForDevelopmentPurposesOnlyChangeInProduction";

    private final Environment env;

    @Value("${auth.jwt.secret}")
    private String secret;

    @Value("${auth.jwt.expiration}")
    private Long expiration;

    @Bean
    public JwtUtils jwtUtils() {
        return JwtUtils.builder().withExpiration(expiration).withSecret(secret).build();
    }
}
