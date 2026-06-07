package com.thworld.gateway_service.config;

import com.thworld.gateway_service.routing.Route;
import com.thworld.gateway_service.routing.RouteRegistry;
import lombok.RequiredArgsConstructor;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;

@Configuration
@RequiredArgsConstructor
public class RouterConfig {
    private final RouteRegistry routeRegistry;

    private final String[] authPaths = {
            "/api/v1/auth/**",
            "/api/v1/users/**",
            "/api/v1/groups/**",
            "/api/v1/api-connections/**",
            "/api/v1/view-functions/**"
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
    public RouteLocator routeLocator(RouteLocatorBuilder builder) {
        routeRegistry.registerInsecureRoute("auth-service", "lb://auth-service", authPaths);
        routeRegistry.registerSecureRoute("common-service", "lb://common-service", commonPaths);
        routeRegistry.registerInsecureRoute("scheduling-service", "lb://scheduling-service", schedulePaths);

        var locatorBuilder = builder.routes();

        for (Route route : routeRegistry.routes()) {
            locatorBuilder = locatorBuilder.route(route.getId(), (spec) -> {
                String uri = route.getUri();
                String[] paths = route.getPaths();

                if (route.isSecure()) {
                    return spec.path(paths)
                            .uri(uri);
                }

                return spec.path(paths).uri(uri);
            });
        }

        locatorBuilder.route("fallback-route", r ->
                r.path("/**")
                        .filters(f -> f.setStatus(HttpStatus.NOT_FOUND))
                        .uri("no://op")
        );

        return locatorBuilder.build();
    }
}
