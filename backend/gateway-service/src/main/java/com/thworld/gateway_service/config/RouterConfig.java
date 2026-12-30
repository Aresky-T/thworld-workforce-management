package com.thworld.gateway_service.config;

import com.thworld.gateway_service.routing.Route;
import com.thworld.gateway_service.routing.RouteRegistry;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.filter.ratelimit.RedisRateLimiter;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.cloud.gateway.support.RouteMetadataUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;

@Configuration
@RequiredArgsConstructor
public class RouterConfig {
    private final RouteRegistry routeRegistry;

    private final String[] authSensitivePaths = {
            "/api/v1/auth/signin",
            "/api/v1/auth/forgot-password",
            "/api/v1/auth/reset-password",
            "/api/v1/auth/change-password/first-login",
            "/api/v1/auth/change-password"
    };
    private final String[] authSessionPaths = {
            "/api/v1/auth/refresh-token",
            "/api/v1/auth/check-session",
            "/api/v1/auth/select-role",
            "/api/v1/auth/sign-out",
            "/api/v1/auth/validate-token"
    };
    private final String[] ssePaths = {
            "/api/v1/sse/**",
            "/api/v1/schedules/sse/**",
    };
    private final String[] authPaths = {
            "/api/v1/auth/**",
            "/api/v1/users/**",
            "/api/v1/devices/**",
            "/api/v1/groups/**",
            "/api/v1/api-connections/**",
            "/api/v1/view-functions/**",
            "/api/v1/portals/**",
    };
    private final String[] commonPaths = {
            "/api/v1/sysvars/**",
            "/api/v1/locations/**",
            "/api/v1/branches/**",
            "/api/v1/zones/**",
            "/api/v1/shifts/**",
            "/api/v1/skills/**",
            "/api/v1/positions/**",
            "/api/v1/staffs/**",
            "/api/v1/staff-skills/**",
            "/api/v1/staff-contracts/**",
            "/api/v1/notification-templates/**",
            "/api/v1/notifications/**",
            "/api/v1/sse/**",
    };
    private final String[] schedulePaths = {
            "/api/v1/schedules/**",
            "/api/v1/schedule-requirements/**",
            "/api/v1/staff-requests/**",
    };

    @Bean
    public RouteLocator routeLocator(
            RouteLocatorBuilder builder,
            @Qualifier("defaultRateLimiter") RedisRateLimiter defaultRateLimiter,
            @Qualifier("authRateLimiter") RedisRateLimiter authRateLimiter,
            @Qualifier("authSessionRateLimiter") RedisRateLimiter authSessionRateLimiter,
            @Qualifier("sseConnectRateLimiter") RedisRateLimiter sseConnectRateLimiter,
            @Qualifier("userKeyResolver") KeyResolver userKeyResolver,
            @Qualifier("ipKeyResolver") KeyResolver ipKeyResolver
    ) {
        routeRegistry.registerInsecureRoute("auth-service", "lb://auth-service", authPaths);
        routeRegistry.registerSecureRoute("common-service", "lb://common-service", commonPaths);
        routeRegistry.registerInsecureRoute("scheduling-service", "lb://scheduling-service", schedulePaths);

        KeyResolver apiKeyResolver = RateLimitConfig.scoped("api", userKeyResolver);
        var locatorBuilder = builder.routes();

        // 1a) Auth nhạy cảm (chống brute-force): limit chặt theo IP, ưu tiên khớp trước (order -1)
        locatorBuilder = locatorBuilder.route("auth-sensitive", r -> r.order(-1)
                .path(authSensitivePaths)
                .filters(f -> f.requestRateLimiter(c -> c
                        .setRateLimiter(authRateLimiter)
                        .setKeyResolver(RateLimitConfig.scoped("auth-sensitive", ipKeyResolver))))
                .uri("lb://auth-service"));

        // 1b) Auth vận hành phiên: limit mềm hơn theo IP (hỗ trợ NAT chi nhánh)
        locatorBuilder = locatorBuilder.route("auth-session", r -> r.order(-1)
                .path(authSessionPaths)
                .filters(f -> f.requestRateLimiter(c -> c
                        .setRateLimiter(authSessionRateLimiter)
                        .setKeyResolver(RateLimitConfig.scoped("auth-session", ipKeyResolver))))
                .uri("lb://auth-service"));

        // 2) SSE streams: bucket riêng cho từng service, không đụng bucket API nghiệp vụ
        locatorBuilder = locatorBuilder.route("sse-common", r -> r.order(-1)
                .path(ssePaths[0])
                .filters(f -> f.requestRateLimiter(c -> c
                        .setRateLimiter(sseConnectRateLimiter)
                        .setKeyResolver(RateLimitConfig.scoped("sse-common", userKeyResolver))))
                .metadata(RouteMetadataUtils.RESPONSE_TIMEOUT_ATTR, -1)
                .uri("lb://common-service"));
        locatorBuilder = locatorBuilder.route("sse-scheduling", r -> r.order(-1)
                .path(ssePaths[1])
                .filters(f -> f.requestRateLimiter(c -> c
                        .setRateLimiter(sseConnectRateLimiter)
                        .setKeyResolver(RateLimitConfig.scoped("sse-scheduling", userKeyResolver))))
                .metadata(RouteMetadataUtils.RESPONSE_TIMEOUT_ATTR, -1)
                .uri("lb://scheduling-service"));

        // 3) Các route nghiệp vụ: chung bucket "api" theo User (fallback "api:ip:<ip>")
        for (Route route : routeRegistry.routes()) {
            locatorBuilder = locatorBuilder.route(route.getId(), spec -> spec
                    .path(route.getPaths())
                    .filters(f -> f.requestRateLimiter(c -> c
                            .setRateLimiter(defaultRateLimiter)
                            .setKeyResolver(apiKeyResolver)))
                    .uri(route.getUri()));
        }

        locatorBuilder.route("fallback-route", r -> r.order(Ordered.LOWEST_PRECEDENCE)
                .path("/**")
                .filters(f -> f.setStatus(HttpStatus.NOT_FOUND))
                .uri("no://op")
        );

        return locatorBuilder.build();
    }
}
