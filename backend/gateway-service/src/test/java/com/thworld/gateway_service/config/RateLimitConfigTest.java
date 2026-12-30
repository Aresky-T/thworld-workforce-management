package com.thworld.gateway_service.config;

import com.thworld.gateway_service.filter.RateLimitResponseFilter;
import com.thworld.gateway_service.utils.JwtUtils;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.test.StepVerifier;

import java.net.InetSocketAddress;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class RateLimitConfigTest {
    private static final String TEST_SECRET =
            "Hn931U2xq+Kal2zVhGqNYLumWR1OHM93LQdA2wvNqCDzTselESUzK/kJWNVsQqq0ihDHDXjS2oFgF9zyADtetw==";

    private final RateLimitConfig config = new RateLimitConfig();
    private final JwtUtils jwtUtils = JwtUtils.builder().withSecret(TEST_SECRET).withExpiration(60_000L).build();
    private final KeyResolver ipKeyResolver = config.ipKeyResolver(0);
    private final KeyResolver userKeyResolver = config.userKeyResolver(jwtUtils, ipKeyResolver);

    @Test
    void scopedKeyResolvers_neverCollideForSameAuthenticatedUser() {
        String token = jwtUtils.generateToken("staff01");
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/v1/shifts")
                        .remoteAddress(new InetSocketAddress("10.0.0.5", 12345))
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token));

        String apiKey = RateLimitConfig.scoped("api", userKeyResolver).resolve(exchange).block();
        String sseCommonKey = RateLimitConfig.scoped("sse-common", userKeyResolver).resolve(exchange).block();
        String sseScheduleKey = RateLimitConfig.scoped("sse-scheduling", userKeyResolver).resolve(exchange).block();

        assertEquals("api:user:staff01", apiKey);
        assertEquals("sse-common:user:staff01", sseCommonKey);
        assertEquals("sse-scheduling:user:staff01", sseScheduleKey);
        assertEquals(3, Set.of(apiKey, sseCommonKey, sseScheduleKey).size());
    }

    @Test
    void scopedKeyResolvers_fallbackIpDoesNotCollideWithAuthRoutes() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/v1/shifts")
                        .remoteAddress(new InetSocketAddress("10.0.0.5", 12345)));

        String apiFallbackKey = RateLimitConfig.scoped("api", userKeyResolver).resolve(exchange).block();
        String authSensitiveKey = RateLimitConfig.scoped("auth-sensitive", ipKeyResolver).resolve(exchange).block();
        String authSessionKey = RateLimitConfig.scoped("auth-session", ipKeyResolver).resolve(exchange).block();

        assertEquals("api:ip:10.0.0.5", apiFallbackKey);
        assertEquals("auth-sensitive:ip:10.0.0.5", authSensitiveKey);
        assertEquals("auth-session:ip:10.0.0.5", authSessionKey);
        assertEquals(3, Set.of(apiFallbackKey, authSensitiveKey, authSessionKey).size());
    }

    @Test
    void rateLimitResponseFilter_setsRetryAfterHeaderOn429() {
        RateLimitResponseFilter filter = new RateLimitResponseFilter();
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/v1/shifts"));
        exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
        exchange.getResponse().getHeaders().add("X-RateLimit-Replenish-Rate", "20");
        exchange.getResponse().getHeaders().add("X-RateLimit-Requested-Tokens", "1");

        StepVerifier.create(filter.filter(exchange, ex -> ex.getResponse().setComplete()))
                .verifyComplete();

        assertEquals("1", exchange.getResponse().getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
    }
}
