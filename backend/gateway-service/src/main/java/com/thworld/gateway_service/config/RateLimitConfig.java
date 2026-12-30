package com.thworld.gateway_service.config;

import com.thworld.gateway_service.utils.JwtUtils;
import io.jsonwebtoken.JwtException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.filter.ratelimit.RedisRateLimiter;
import org.springframework.cloud.gateway.support.ipresolver.RemoteAddressResolver;
import org.springframework.cloud.gateway.support.ipresolver.XForwardedRemoteAddressResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import reactor.core.publisher.Mono;

import java.net.InetSocketAddress;

@Configuration
public class RateLimitConfig {
    private static final String BEARER_PREFIX = "Bearer ";

    /**
     * Tách bucket Redis theo phạm vi để các RedisRateLimiter không ghi đè/clamp token của nhau.
     */
    public static KeyResolver scoped(String scope, KeyResolver delegate) {
        return exchange -> delegate.resolve(exchange).map(key -> scope + ":" + key);
    }

    /**
     * Limiter mặc định cho API nghiệp vụ: 30 req/s, burst 60.
     * shortcut: hardcoded, move to @ConfigurationProperties when env-specific tuning is needed.
     */
    @Bean
    @Primary
    public RedisRateLimiter defaultRateLimiter() {
        return new RedisRateLimiter(30, 60, 1);
    }

    /**
     * Limiter chặt theo IP cho endpoint auth nhạy cảm (chống brute-force):
     * replenishRate = 1, burstCapacity = 60, requestedTokens = 6
     * => Burst tối đa 10 requests (60/6), tốc độ phục hồi 1 request mỗi 6 giây (~10 req/phút/IP).
     */
    @Bean
    public RedisRateLimiter authRateLimiter() {
        return new RedisRateLimiter(1, 60, 6);
    }

    /**
     * Limiter theo IP cho endpoint vận hành phiên (check-session, refresh-token, select-role, sign-out):
     * 5 req/s, burst 30 — đủ cho nhiều nhân viên cùng NAT Wi-Fi mở app vào giờ đổi ca.
     */
    @Bean
    public RedisRateLimiter authSessionRateLimiter() {
        return new RedisRateLimiter(5, 30, 1);
    }

    /**
     * Limiter cho bắt tay SSE (áp dụng riêng cho từng route sse-common & sse-scheduling):
     * => Cho phép burst tối đa 8 kết nối SSE/route (16/2),
     *    tốc độ phục hồi 1 lần kết nối mỗi 2 giây (~30 lần kết nối/phút/user).
     */
    @Bean
    public RedisRateLimiter sseConnectRateLimiter() {
        return new RedisRateLimiter(1, 16, 2);
    }

    /**
     * Key theo IP, null-safe, chỉ tin X-Forwarded-For khi cấu hình trusted-proxy-count > 0.
     */
    @Bean
    public KeyResolver ipKeyResolver(@Value("${rate-limit.trusted-proxy-count:0}") int trustedProxyCount) {
        RemoteAddressResolver resolver = trustedProxyCount > 0
                ? XForwardedRemoteAddressResolver.maxTrustedIndex(trustedProxyCount)
                : new RemoteAddressResolver() {};
        return exchange -> {
            InetSocketAddress address = resolver.resolve(exchange);
            String ip = address != null && address.getAddress() != null
                    ? address.getAddress().getHostAddress()
                    : "unknown";
            return Mono.just("ip:" + ip);
        };
    }

    /**
     * Key theo user: lấy "sub" từ JWT ĐÃ VERIFY chữ ký (HMAC, cùng secret với auth-service).
     * Token thiếu/sai/hết hạn -> fallback sang ipKeyResolver.
     */
    @Bean
    @Primary
    public KeyResolver userKeyResolver(
            JwtUtils jwtUtils,
            @Qualifier("ipKeyResolver") KeyResolver ipKeyResolver
    ) {
        return exchange -> {
            String header = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
            if (header != null && header.startsWith(BEARER_PREFIX)) {
                try {
                    String token = header.substring(BEARER_PREFIX.length());
                    String subject = jwtUtils.getSubjectFromToken(token);
                    if (subject != null && !subject.isBlank()) {
                        return Mono.just("user:" + subject);
                    }
                } catch (JwtException | IllegalArgumentException ignored) {
                    // Token không hợp lệ: service phía sau sẽ trả 401, tại gateway fallback rate limit theo IP
                }
            }
            return ipKeyResolver.resolve(exchange);
        };
    }
}
