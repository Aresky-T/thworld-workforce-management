package com.thworld.auth_service.service.cache;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.auth_service.dto.UserSessionCache;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.jwt.JwtUtils;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.common_service.proto.user.v1.User;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.ReactiveRedisTemplate;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.TimeoutException;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserCachingServiceImp implements UserCachingService {
    private static final String ACCESS_TOKEN_PREFIX = "thworld_auth_service:access_token:";
    private static final String BLACKLIST_PREFIX = "thworld_auth_service:blacklist:";
    private static final String ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE = "thworld_auth_service:user_sessions:%s:access_token_ids:%s";
    private static final String USER_SESSION_KEY_TEMPLATE = "thworld_auth_service:user_sessions:%s";
    private static final Logger log = LoggerFactory.getLogger(UserCachingServiceImp.class);

    private record CacheData(String key, String value, Duration ttl) { }

    private final ReactiveRedisTemplate<String, Object> redisTemplate;
    private final JwtUtils jwtUtils;
    private final ObjectMapper objectMapper;

    @Override
    public Mono<UserSessionCache> getUserSessionCache(String sessionToken) {
        return redisTemplate.opsForHash().entries(USER_SESSION_KEY_TEMPLATE.formatted(sessionToken))
                .collectList()
                .map(entries -> UserSessionCache.builder()
                        .build());
    }

    @Override
    public Mono<Boolean> cacheUserSession(UserSession session, User user) {
        return Mono.justOrEmpty(session)
                .map(this::isValidUserSession)
                .flatMap(isValidSession -> {
                    if (isValidSession) {
                        String cacheKey = USER_SESSION_KEY_TEMPLATE.formatted(session.getSessionToken());
                        Duration ttl = Duration.between(LocalDateTime.now(), session.getExpireAt());
                        return cacheUserSessionHashByKey(ACCESS_TOKEN_PREFIX.concat(cacheKey), session, user, ttl);
                    }
                    return Mono.just(false);
                });
    }

    @Override
    public Mono<Boolean> cacheUserDataByAccessToken(String accessToken, User user) {
        return Mono.justOrEmpty(accessToken)
                .flatMap(this::isValidAccessToken)
                .filter(Boolean.TRUE::equals)
                .zipWith(getAccessTokenTTL(accessToken))
                .flatMap(tupple -> {
                    boolean isValid = tupple.getT1();
                    if (!isValid) {
                        return cacheAccessTokenToBlacklist(accessToken).thenReturn(false);
                    }
                    return cacheUserDataHashByKey(ACCESS_TOKEN_PREFIX.concat(accessToken), user, tupple.getT2());
                });
    }

    @Override
    public Mono<Boolean> cacheUserDataByAccessToken(String accessToken, User user, Duration ttl) {
        return Mono.justOrEmpty(accessToken)
                .flatMap(this::isValidAccessToken)
                .filter(Boolean.TRUE::equals)
                .flatMap(isValid -> {
                    if (!isValid) {
                        return cacheAccessTokenToBlacklist(accessToken);
                    }
                    String key = ACCESS_TOKEN_PREFIX.concat(accessToken);
                    return redisTemplate.opsForValue().set(key, user, ttl);
                })
                .thenReturn(Boolean.TRUE);
    }

    @Override
    public Mono<Map<String, Object>> getUserDataByAccessToken(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(ACCESS_TOKEN_PREFIX::concat)
                .filterWhen(this::isExistingKey)
                .flatMap(key -> redisTemplate.opsForHash().entries(key)
                        .collect(Collectors.toMap(e -> String.valueOf(e.getKey()), Map.Entry::getValue)));
    }

    @Override
    public Mono<Boolean> deleteUserDataByAccessToken(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(ACCESS_TOKEN_PREFIX::concat)
                .flatMap(redisTemplate::delete)
                .thenReturn(true);
    }

    @Override
    public Mono<Boolean> cacheAccessTokenToWhitelist(UserSession userSession, String accessToken) {
        return Mono.fromCallable(() -> {
            Claims claims = jwtUtils.getClaimsFromToken(accessToken);
            long nowMillis = System.currentTimeMillis();
            long accessTokenExpireMillis = claims.getExpiration().getTime();
            long sessionExpireMillis = userSession.getExpireAt()
                    .atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();

            if (sessionExpireMillis < nowMillis || accessTokenExpireMillis < nowMillis) {
                log.info("[cacheAccessTokenToWhitelist] session (or access token) is expired!");
                return null;
            }

            String tokenId = claims.getId();
            String key = String.format(ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE, userSession.getId(), tokenId);
            long keyExpireMillis = Math.min(sessionExpireMillis, accessTokenExpireMillis);
            Duration keyTTL = Duration.ofMillis(keyExpireMillis - nowMillis);
            return new CacheData(key, accessToken, keyTTL);
        })
                .subscribeOn(Schedulers.boundedElastic())
                .flatMap(this::cache)
                .doOnError(err -> log.error("[cacheAccessTokenToWhitelist] an error occurred with message: {}",
                        err.getMessage()))
                .onErrorReturn(Boolean.FALSE);
    }

    @Override
    public Mono<Boolean> cacheAccessTokenToWhitelist(String username, String accessToken) {
        return Mono.justOrEmpty(String.format(ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE, username, accessToken))
                .thenReturn(true);
    }

    @Override
    public Mono<Boolean> cacheAccessTokenToBlacklist(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(BLACKLIST_PREFIX::concat)
                .zipWith(getAccessTokenTTL(accessToken))
                .flatMap(tupple2 -> {
                    String key = tupple2.getT1();
                    Duration ttl = tupple2.getT2();
                    return redisTemplate.opsForValue().set(key, "blacklisted", ttl);
                })
                .thenReturn(true);
    }

    @Override
    public Mono<Boolean> isAccessTokenBlacklisted(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(BLACKLIST_PREFIX::concat)
                .flatMap(redisTemplate.opsForValue()::get)
                .map(Objects::nonNull)
                .defaultIfEmpty(false);
    }

    @Override
    public Mono<Boolean> removeAccessTokenWhiteList(UserSession session) {
        return Mono.justOrEmpty(String.format(ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE, session.getId(), "*"))
                .flatMap(this::deleteCacheWithPattern)
                .onErrorResume(err -> {
                    log.error("[removeAccessTokenWhiteList] Failed for user {}: {}", session.getId(), err.getMessage());
                    return Mono.error(new AuthException("Không thể xóa cache"));
                })
                .thenReturn(true);
    }

    @Override
    public Mono<Boolean> clearUserSessionCache(User user) {
        return Mono.justOrEmpty(String.format("auth_service:user_sessions:%s*", user.getId()))
                .flatMap(this::deleteCacheWithPattern)
                .onErrorResume(err -> Mono.error(new AuthException("Không thể xóa cache")))
                .thenReturn(true);
    }

    @Override
    public Mono<Boolean> clearAllUserSessions() {
        return this.deleteCacheWithPattern("auth_service:user_sessions:*")
                .doOnSuccess(deletedKeys -> log.info("[clearAllUserSessions] Successfully deleted {} user sessions!", deletedKeys))
                .onErrorResume(err -> Mono.error(new AuthException("Không thể xóa cache")))
                .thenReturn(true);
    }

    private Mono<Boolean> cacheUserSessionHashByKey(String key, UserSession session, User user, Duration ttl) {
        return Mono.justOrEmpty(key).flatMap(cacheKey -> {
            Map<String, Object> userDataMap = new HashMap<>();
            GeneralResources.setValueToMap(userDataMap, "id", session.getId().toString());
            GeneralResources.setValueToMap(userDataMap, "username", user.getUsername());
            GeneralResources.setValueToMap(userDataMap, "email", user.getEmail().getValue());
            GeneralResources.setValueToMap(userDataMap,  "role", session.getRole());
            GeneralResources.setValueToMap(userDataMap, "ipAddress", session.getIpAddress());
            GeneralResources.setValueToMap(userDataMap,  "userAgent", session.getUserAgent());

            return redisTemplate.opsForHash().putAll(cacheKey, userDataMap)
                    .flatMap(success -> {
                        if (success) {
                            return redisTemplate.expire(cacheKey, ttl)
                                    .thenReturn(true);
                        }

                        return Mono.just(false);
                    });
        });
    }

    private Mono<Boolean> cacheUserDataHashByKey(String key, User user, Duration ttl) {
        return Mono.justOrEmpty(key).flatMap(cacheKey -> {
            Map<String, Object> userDataMap = Map.of(
                    "id", user.getId(),
                    "username", user.getUsername(),
                    "email", user.getEmail(),
                    "status", user.getStatus(),
                    "roles", user.getRolesList().stream().toList()
            );

            return redisTemplate.opsForHash().putAll(cacheKey, userDataMap)
                    .flatMap(success -> {
                        if (success) {
                            return redisTemplate.expire(cacheKey, ttl)
                                    .thenReturn(true);
                        }

                        return Mono.just(false);
                    });
        });
    }

    private Mono<Boolean> isExistingKey(String key) {
        return redisTemplate.hasKey(key)
                .filter(Boolean.TRUE::equals)
                .map(Objects::nonNull)
                .defaultIfEmpty(false);
    }

    private Mono<Duration> getAccessTokenTTL(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(jwtUtils::getClaimsFromToken)
                .map(claims -> Duration.ofMillis(claims.getExpiration().getTime() - System.currentTimeMillis()));
    }

    private Mono<LocalDateTime> getAccessTokenExpiresAt(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(jwtUtils::getClaimsFromToken)
                .map(claims -> LocalDateTime.ofInstant(claims.getExpiration().toInstant(), ZoneId.systemDefault()));
    }

    private boolean isValidUserSession(UserSession session) {
        return ActiveStatus.ACTIVE.equals(session.getActiveStatus())
        && LocalDateTime.now().isBefore(session.getExpireAt());
    }

    private Mono<Boolean> isValidAccessToken(String accessToken) {
        return Mono.justOrEmpty(accessToken)
                .map(jwtUtils::isValidToken);
    }

    private Mono<Boolean> cache(CacheData cacheData) {
        if (cacheData == null) {
            return Mono.just(Boolean.FALSE);
        }

        return redisTemplate.opsForValue()
                .set(cacheData.key, cacheData.value, cacheData.ttl)
                .timeout(Duration.ofSeconds(5))
                .doOnSuccess(result -> log.debug("Successfully cached key: {}", cacheData.key))
                .doOnError(TimeoutException.class, err -> log.error("Timeout for cache key: {}", cacheData.key));
    }

    private Mono<Long> deleteCacheWithPattern(String pattern) {
        log.info("[deleteCacheWithPattern] Starting scan for pattern: {}", pattern);
        return redisTemplate.scan(ScanOptions.scanOptions().match(pattern).count(100).build())
                .doOnNext(key -> log.debug("[deleteCacheWithPattern] Found key: {}", key))
                .doOnComplete(() -> log.debug("[deleteCacheWithPattern] Scan completed!"))
                .doOnError(err -> log.error("[deleteCacheWithPattern] Scan error: {}", err.getMessage()))
                .collectList()
                .doOnNext(keys -> log.info("[deleteCacheWithPattern] Buffered {} keys", keys.size()))
                .flatMap(keys -> {
                    if (keys.isEmpty()) {
                        log.info("[deleteCacheWithPattern] Empty buffer, returning 0");
                        return Mono.just(0L);
                    }

                    log.info("[deleteCacheWithPattern] Deleting {} keys", keys.size());
                    return redisTemplate.delete(keys.toArray(new String[0]))
                            .doOnSuccess(count -> log.info("[deleteCacheWithPattern] Deleted {} keys", count))
                            .defaultIfEmpty(0L);
                })
                .doOnSuccess(count -> log.info("[deleteCacheWithPattern] Total deleted {} keys", count))
                .timeout(Duration.ofSeconds(5))
                .doOnError(TimeoutException.class,
                        err -> log.error("[deleteCacheWithPattern] Timeout for pattern: {}", pattern));
    }
}
