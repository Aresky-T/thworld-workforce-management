package com.thworld.common_service.config;

import jwt.com.aresky.jwt.JwtProperties;
import jwt.com.aresky.jwt.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;

@Configuration
@RequiredArgsConstructor
public class JwtConfig {
    private final Environment env;

    @Bean
    @Primary
    public JwtProperties jwtProperties() {
        JwtProperties jwtProperties = new JwtProperties();
        jwtProperties.setExpiration(24 * 3_600L);
        jwtProperties.setSecret(env.getProperty("jwt.secret"));
        return jwtProperties;
    }

    @Bean
    public JwtUtils jwtUtils(JwtProperties jwtProperties) {
        return JwtUtils.builder()
                .withSecret(jwtProperties.getSecret())
                .withExpiration(jwtProperties.getExpiration())
                .build();
    }
}
