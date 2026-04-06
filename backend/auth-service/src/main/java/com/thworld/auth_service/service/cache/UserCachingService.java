package com.thworld.auth_service.service.cache;

import com.thworld.auth_service.dto.UserSessionCache;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.common_service.proto.user.v1.User;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Map;

public interface UserCachingService {
    Mono<UserSessionCache> getUserSessionCache(String sessionToken);

    Mono<Boolean> cacheUserSession(UserSession session, User user);

    Mono<Boolean> cacheUserDataByAccessToken(String accessToken, User user);

    Mono<Boolean> cacheUserDataByAccessToken(String accessToken, User user, Duration ttl);

    Mono<Map<String, Object>> getUserDataByAccessToken(String accessToken);

    Mono<Boolean> deleteUserDataByAccessToken(String accessToken);

    Mono<Boolean> cacheAccessTokenToWhitelist(UserSession userSession, String accessToken);

    Mono<Boolean> cacheAccessTokenToWhitelist(String username, String accessToken);

    Mono<Boolean> cacheAccessTokenToBlacklist(String accessToken);

    Mono<Boolean> isAccessTokenBlacklisted(String accessToken);

    Mono<Boolean> removeAccessTokenWhiteList(UserSession session);

    Mono<Boolean> clearUserSessionCache(User user);

    Mono<Boolean> clearAllUserSessions();
}
