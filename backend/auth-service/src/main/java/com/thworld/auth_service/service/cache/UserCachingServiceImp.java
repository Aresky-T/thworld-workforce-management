package com.thworld.auth_service.service.cache;

// import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.auth_service.dto.auth.UserSessionCache;
import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.util.GeneralResources;
import io.jsonwebtoken.Claims;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserCachingServiceImp implements UserCachingService {
    private static final String ACCESS_TOKEN_PREFIX = "thworld_auth_service:access_token:";
    private static final String BLACKLIST_PREFIX = "thworld_auth_service:blacklist:";
    private static final String ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE = "thworld_auth_service:user_sessions:%s:access_token_ids:%s";
    private static final String USER_SESSION_KEY_TEMPLATE = "thworld_auth_service:user_sessions:%s";
    private static final String TOKEN_STATUS_PREFIX = "thworld_auth_service:token_status:";
    private static final String FIRST_LOGIN_TOKEN_PREFIX = "thworld_auth_service:first_login_token:";
    private static final Logger log = LoggerFactory.getLogger(UserCachingServiceImp.class);

    private record CacheData(String key, String value, Duration ttl) { }

    private final RedisTemplate<String, Object> redisTemplate;
    private final JwtUtils jwtUtils;
    private final Messages messages;
    // private final ObjectMapper objectMapper;

    @Override
    public UserSessionCache getUserSessionCache(String sessionToken) {
        // String cacheKey = USER_SESSION_KEY_TEMPLATE.formatted(sessionToken);
        // Map<Object, Object> entries = redisTemplate.opsForHash().entries(cacheKey);
        return UserSessionCache.builder().build();
    }

    @Override
    public Boolean cacheUserSession(UserSession session, User user) {
        if (session == null) return false;
        if (!isValidUserSession(session)) return false;

        String cacheKey = USER_SESSION_KEY_TEMPLATE.formatted(session.getSessionToken());
        Duration ttl = Duration.between(LocalDateTime.now(), session.getExpireAt());
        return cacheUserSessionHashByKey(ACCESS_TOKEN_PREFIX.concat(cacheKey), session, user, ttl);
    }

    @Override
    public Boolean cacheUserDataByAccessToken(String accessToken, User user) {
        if (accessToken == null) return false;

        boolean isValid = isValidAccessToken(accessToken);
        if (!isValid) {
            cacheAccessTokenToBlacklist(accessToken);
            return false;
        }

        Duration ttl = getAccessTokenTTL(accessToken);
        return cacheUserDataHashByKey(ACCESS_TOKEN_PREFIX.concat(accessToken), user, ttl);
    }

    @Override
    public Boolean cacheUserDataByAccessToken(String accessToken, User user, Duration ttl) {
        if (accessToken == null) return false;

        boolean isValid = isValidAccessToken(accessToken);
        if (!isValid) {
            cacheAccessTokenToBlacklist(accessToken);
            return false;
        }

        String key = ACCESS_TOKEN_PREFIX.concat(accessToken);
        redisTemplate.opsForValue().set(key, user, ttl);
        return true;
    }

    @Override
    public Map<String, Object> getUserDataByAccessToken(String accessToken) {
        if (accessToken == null) return Collections.emptyMap();

        String key = ACCESS_TOKEN_PREFIX.concat(accessToken);
        if (!redisTemplate.hasKey(key)) return Collections.emptyMap();

        return redisTemplate.opsForHash().entries(key)
                .entrySet().stream()
                .collect(Collectors.toMap(e -> String.valueOf(e.getKey()), Map.Entry::getValue));
    }


    @Override
    public Boolean deleteUserDataByAccessToken(String accessToken) {
        if (accessToken == null) return false;
        redisTemplate.delete(ACCESS_TOKEN_PREFIX.concat(accessToken));
        return true;
    }

    @Override
    public Boolean cacheAccessTokenToWhitelist(UserSession userSession, String accessToken) {
        try {
            Claims claims = jwtUtils.getClaimsFromToken(accessToken);
            long nowMillis = System.currentTimeMillis();
            long accessTokenExpireMillis = claims.getExpiration().getTime();
            long sessionExpireMillis = userSession.getExpireAt()
                    .atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();

            if (sessionExpireMillis < nowMillis || accessTokenExpireMillis < nowMillis) {
                log.info("[cacheAccessTokenToWhitelist] session (or access token) is expired!");
                return false;
            }

            String tokenId = claims.getId();
            String key = String.format(ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE, userSession.getId(), tokenId);
            long keyExpireMillis = Math.min(sessionExpireMillis, accessTokenExpireMillis);
            Duration keyTTL = Duration.ofMillis(keyExpireMillis - nowMillis);

            return cache(new CacheData(key, accessToken, keyTTL));
        } catch (Exception err) {
            log.error("[cacheAccessTokenToWhitelist] an error occurred with message: {}", err.getMessage());
            return false;
        }
    }

    @Override
    public Boolean cacheAccessTokenToBlacklist(String accessToken) {
        if (accessToken == null) return false;

        String key = BLACKLIST_PREFIX.concat(accessToken);
        Duration ttl = getAccessTokenTTL(accessToken);
        redisTemplate.opsForValue().set(key, "blacklisted", ttl);
        return true;
    }

    @Override
    public Boolean isAccessTokenBlacklisted(String accessToken) {
        if (accessToken == null) return false;

        String key = BLACKLIST_PREFIX.concat(accessToken);
        return redisTemplate.opsForValue().get(key) != null;
    }

    @Override
    public Boolean removeAccessTokenWhiteList(UserSession session) {
        try {
            String pattern = String.format(ACCESS_TOKEN_WHITELIST_KEY_TEMPLATE, session.getId(), "*");
            deleteCacheWithPattern(pattern);
            return true;
        } catch (Exception err) {
            log.error("[removeAccessTokenWhiteList] Failed for user {}: {}", session.getId(), err.getMessage());
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_delete_cache"));
        }
    }

    @Override
    public Boolean clearUserSessionCache(User user) {
        try {
            deleteCacheWithPattern(String.format("thworld_auth_service:user_sessions:%s*", user.getId()));
            return true;
        } catch (Exception err) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_delete_cache"));
        }
    }

    @Override
    public Boolean clearAllUserSessions() {
        try {
            long deletedSessions = deleteCacheWithPattern("thworld_auth_service:user_sessions:*");
            long deletedTokens = deleteCacheWithPattern(TOKEN_STATUS_PREFIX + "*");
            log.info("[clearAllUserSessions] Successfully deleted {} user sessions and {} token statuses!", deletedSessions, deletedTokens);
            return true;
        } catch (Exception err) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_delete_cache"));
        }
    }

    private boolean cacheUserSessionHashByKey(String key, UserSession session, User user, Duration ttl) {
        if (key == null) return false;

        Map<String, Object> userDataMap = new HashMap<>();
        GeneralResources.setValueToMap(userDataMap, "id", session.getId().toString());
        GeneralResources.setValueToMap(userDataMap, "username", user.getUsername());
        GeneralResources.setValueToMap(userDataMap, "email", user.getEmail());
        GeneralResources.setValueToMap(userDataMap, "role", session.getRole());
        GeneralResources.setValueToMap(userDataMap, "ipAddress", session.getIpAddress());
        GeneralResources.setValueToMap(userDataMap, "userAgent", session.getUserAgent());

        redisTemplate.opsForHash().putAll(key, userDataMap);
        return Boolean.TRUE.equals(redisTemplate.expire(key, ttl));
    }

    private boolean cacheUserDataHashByKey(String key, User user, Duration ttl) {
        if (key == null) return false;

        Map<String, Object> userDataMap = Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "status", user.getStatus(),
                "roles", user.getGroups().stream().map(Group::getCode).toList()
        );

        redisTemplate.opsForHash().putAll(key, userDataMap);
        return Boolean.TRUE.equals(redisTemplate.expire(key, ttl));
    }

    private boolean isValidUserSession(UserSession session) {
        return ActiveStatus.ACTIVE.equals(session.getActiveStatus())
                && LocalDateTime.now().isBefore(session.getExpireAt());
    }

    private boolean isValidAccessToken(String accessToken) {
        return accessToken != null && jwtUtils.isValidToken(accessToken);
    }

    private Duration getAccessTokenTTL(String accessToken) {
        Claims claims = jwtUtils.getClaimsFromToken(accessToken);
        return Duration.ofMillis(claims.getExpiration().getTime() - System.currentTimeMillis());
    }

    private boolean cache(CacheData cacheData) {
        if (cacheData == null) return false;
        try {
            redisTemplate.opsForValue().set(cacheData.key(), cacheData.value(), cacheData.ttl());
            log.debug("Successfully cached key: {}", cacheData.key());
            return true;
        } catch (Exception err) {
            log.error("Failed to cache key {}: {}", cacheData.key(), err.getMessage());
            return false;
        }
    }

    private long deleteCacheWithPattern(String pattern) {
        log.info("[deleteCacheWithPattern] Starting scan for pattern: {}", pattern);
        List<String> keys = new ArrayList<>();

        try (Cursor<String> cursor = redisTemplate.scan(
                ScanOptions.scanOptions().match(pattern).count(100).build())) {
            cursor.forEachRemaining(key -> {
                log.debug("[deleteCacheWithPattern] Found key: {}", key);
                keys.add(key);
            });
        } catch (Exception err) {
            log.error("[deleteCacheWithPattern] Scan error: {}", err.getMessage());
            throw err;
        }

        log.info("[deleteCacheWithPattern] Buffered {} keys", keys.size());
        if (keys.isEmpty()) {
            log.info("[deleteCacheWithPattern] Empty buffer, returning 0");
            return 0L;
        }

        Long deleted = redisTemplate.delete(keys);
        long count = deleted != null ? deleted : 0L;
        log.info("[deleteCacheWithPattern] Total deleted {} keys", count);
        return count;
    }

    @Override
    public Boolean cacheTokenStatus(String tokenId, String status, Duration ttl) {
        if (tokenId == null || status == null) return false;
        String key = TOKEN_STATUS_PREFIX.concat(tokenId);
        try {
            redisTemplate.opsForValue().set(key, status, ttl);
            return true;
        } catch (Exception err) {
            log.error("[cacheTokenStatus] Failed to cache token status for ID {}: {}", tokenId, err.getMessage());
            return false;
        }
    }

    @Override
    public String getTokenStatus(String tokenId) {
        if (tokenId == null) return null;
        String key = TOKEN_STATUS_PREFIX.concat(tokenId);
        try {
            Object status = redisTemplate.opsForValue().get(key);
            return status != null ? String.valueOf(status) : null;
        } catch (Exception err) {
            log.error("[getTokenStatus] Failed to get token status for ID {}: {}", tokenId, err.getMessage());
            return null;
        }
    }

    @Override
    public Boolean cacheFirstLoginToken(String token, String username, Duration ttl) {
        if (token == null || username == null) return false;
        return cache(new CacheData(FIRST_LOGIN_TOKEN_PREFIX.concat(token), username, ttl));
    }

    @Override
    public String getFirstLoginUsername(String token) {
        if (token == null) return null;
        try {
            Object val = redisTemplate.opsForValue().get(FIRST_LOGIN_TOKEN_PREFIX.concat(token));
            return val != null ? String.valueOf(val) : null;
        } catch (Exception err) {
            log.error("[getFirstLoginUsername] Failed to read first login token: {}", err.getMessage());
            return null;
        }
    }

    @Override
    public Boolean deleteFirstLoginToken(String token) {
        if (token == null) return false;
        try {
            return Boolean.TRUE.equals(redisTemplate.delete(FIRST_LOGIN_TOKEN_PREFIX.concat(token)));
        } catch (Exception err) {
            log.error("[deleteFirstLoginToken] Failed to delete first login token: {}", err.getMessage());
            return false;
        }
    }
}
