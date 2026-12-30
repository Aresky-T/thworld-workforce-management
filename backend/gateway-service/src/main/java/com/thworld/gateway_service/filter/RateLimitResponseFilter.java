package com.thworld.gateway_service.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.support.ServerWebExchangeUtils;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Objects;

@Slf4j
@Component
public class RateLimitResponseFilter implements GlobalFilter, Ordered {
    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpResponse response = exchange.getResponse();
        response.beforeCommit(() -> {
            if (HttpStatus.TOO_MANY_REQUESTS.equals(response.getStatusCode())) {
                HttpHeaders headers = response.getHeaders();
                if (!headers.containsKey(HttpHeaders.RETRY_AFTER)) {
                    headers.add(HttpHeaders.RETRY_AFTER, String.valueOf(estimateRetryAfter(headers)));
                }
                Route route = exchange.getAttribute(ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR);
                log.warn("[RateLimit] 429 route={} {} {} retryAfter={}s remaining={} burst={}",
                        route != null ? route.getId() : "unknown",
                        exchange.getRequest().getMethod(),
                        exchange.getRequest().getURI().getPath(),
                        headers.getFirst(HttpHeaders.RETRY_AFTER),
                        headers.getFirst("X-RateLimit-Remaining"),
                        headers.getFirst("X-RateLimit-Burst-Capacity"));
            }
            return Mono.empty();
        });
        return chain.filter(exchange);
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    private long estimateRetryAfter(HttpHeaders headers) {
        try {
            double replenish = Double.parseDouble(Objects.requireNonNull(headers.getFirst("X-RateLimit-Replenish-Rate")));
            double requested = Double.parseDouble(Objects.requireNonNull(headers.getFirst("X-RateLimit-Requested-Tokens")));
            return Math.max(1, (long) Math.ceil(requested / replenish));
        } catch (Exception e) {
            return 1;
        }
    }
}
