package com.thworld.gateway_service.routing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class RouteRegistry {
    private static final Logger log = LoggerFactory.getLogger(RouteRegistry.class);
    private final Map<String, Route> routes = new HashMap<>();

    public List<Route> routes() {
        return this.routes.values().stream().toList();
    }

    public Route route(String id) {
        return this.routes.get(id);
    }

    public void registerInsecureRoute(String id, String uri, String[] paths) {
        if (!routes.containsKey(id)) {
            log.info("[Route registry] register insecure route id [{}], uri [{}]", id, uri);
            this.routes.put(id, Route.of(id, uri, paths, false));
        }
    }

    public void registerSecureRoute(String id, String uri, String[] paths) {
        if (!routes.containsKey(id)) {
            log.info("[Route registry] register secure route id [{}], uri [{}]", id, uri);
            this.routes.put(id, Route.of(id, uri, paths, true));
        }
    }
}
