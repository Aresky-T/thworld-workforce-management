package com.thworld.gateway_service.routing;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Route {
    private String id;
    private String uri;
    private String[] paths;
    private boolean secure;

    public static Route of(String id, String uri, String[] paths) {
        return of(id, uri, paths, false);
    }

    public static Route of(String id, String uri, String[] paths, boolean secure) {
        return Route.builder()
                .id(id).uri(uri).paths(paths)
                .secure(secure)
                .build();
    }
}