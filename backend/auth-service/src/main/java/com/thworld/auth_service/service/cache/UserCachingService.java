package com.thworld.auth_service.service.cache;

import com.thworld.auth_service.dto.auth.UserSessionCache;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserSession;

import java.time.Duration;
import java.util.Map;

public interface UserCachingService {
    UserSessionCache getUserSessionCache(String sessionToken);

    Boolean cacheUserSession(UserSession session, User user);

    Boolean cacheUserDataByAccessToken(String accessToken, User user);

    Boolean cacheUserDataByAccessToken(String accessToken, User user, Duration ttl);

    Map<String, Object> getUserDataByAccessToken(String accessToken);

    Boolean deleteUserDataByAccessToken(String accessToken);

    Boolean cacheAccessTokenToWhitelist(UserSession userSession, String accessToken);

    Boolean cacheAccessTokenToBlacklist(String accessToken);

    Boolean isAccessTokenBlacklisted(String accessToken);

    Boolean removeAccessTokenWhiteList(UserSession session);

    Boolean clearUserSessionCache(User user);

    Boolean clearAllUserSessions();
}
