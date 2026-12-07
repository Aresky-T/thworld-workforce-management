package com.thworld.auth_service.service.session;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.entity.SessionAccessToken;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.repository.SessionAccessTokenRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.util.DateUtils;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.Duration;
import java.util.*;
import com.thworld.auth_service.service.cache.UserCachingService;

@Service
@RequiredArgsConstructor
public class UserSessionServiceImp implements UserSessionService {

    private final UserSessionRepository userSessionRepository;
    private final SessionAccessTokenRepository accessTokenRepository;
    private final JwtUtils jwtUtils;
    private final Messages messages;
    private final UserCachingService userCachingService;

    @Transactional
    @Override
    public UserSession save(UserSession session) {
        if (session == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.failed_to_save_session_null"));
        }
        return userSessionRepository.save(session);
    }

    @Transactional
    @Override
    public UserSession createSession(User user) {
        return createSession(user, null, null);
    }

    @Transactional
    @Override
    public UserSession createSession(User user, UserDevice device, DeviceContext context) {
        if (device != null && device.getId() != null) {
            // Chỉ thu hồi các phiên active cũ của chính thiết bị này
            List<UserSession> deviceSessions = userSessionRepository
                    .findAllByUserIdAndDeviceIdAndActiveStatus(user.getId(), device.getId(), ActiveStatus.ACTIVE);
            for (UserSession session : deviceSessions) {
                revokeSession(session);
            }
        } else {
            // Fallback khi không có thông tin thiết bị: thu hồi các phiên active của user
            List<UserSession> activeSessions = userSessionRepository.findAllByUserId(user.getId());
            for (UserSession session : activeSessions) {
                if (ActiveStatus.ACTIVE.equals(session.getActiveStatus())) {
                    revokeSession(session);
                }
            }
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expireAt = now.plusDays(1);
        String ipAddress = context != null ? context.getIpAddress() : (device != null ? device.getLastIp() : null);
        String userAgent = context != null ? context.getUserAgent() : (device != null ? device.getUserAgent() : null);
        if (userAgent != null && userAgent.length() > 1000) {
            userAgent = userAgent.substring(0, 1000);
        }

        UserSession userSession = UserSession.builder()
                .user(user)
                .device(device)
                //.role(user.getGroups().getFirst().getCode())
                .activeStatus(ActiveStatus.ACTIVE)
                .sessionToken(GeneralResources.generateRefreshToken())
                .loginAt(now)
                .expireAt(expireAt)
                .ipAddress(ipAddress)
                .userAgent(userAgent)
                .createdAt(now)
                .lastModifiedAt(null)
                .lastUsedAt(now)
                .build();

        return userSessionRepository.save(userSession);
    }

    @Override
    public UserSession findSessionBySessionToken(String sessionToken) {
        return userSessionRepository.findBySessionTokenAndActiveStatus(sessionToken, ActiveStatus.ACTIVE);
    }

    @Override
    public List<UserSession> findAllSessionsByUserId(UUID userId) {
        return userSessionRepository.findAllByUserId(userId);
    }

    @Override
    public boolean existsSessionBySessionToken(String sessionToken) {
        return userSessionRepository.existsBySessionToken(sessionToken);
    }

    @Override
    public boolean existsSessionByUserId(UUID userId) {
        return userSessionRepository.existsByUserId(userId);
    }

    @Override
    public boolean existsSessionByUserIdAndSessionToken(UUID userId, String sessionToken) {
        return userSessionRepository.existsByUserIdAndSessionToken(userId, sessionToken);
    }

    @Override
    public String generateAccessToken(UserSession session) {
        return generateAccessToken(session, session.getUser());
    }

    //@Transactional
    @Override
    public String generateAccessToken(UserSession session, User user) {
        Map<String, Object> props = new HashMap<>();
        props.put("sub", user.getUsername());
        props.put("userId", user.getId());
        props.put("email", user.getEmail());
        props.put("role", session.getRole());
        String accessToken = jwtUtils.generateToken(props);

        return validateSessionAndGenerateAccessToken(session, accessToken);
    }

    private String validateSessionAndGenerateAccessToken(UserSession session, String accessToken) {
        if (!isValidUserSession(session)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_or_expired_session"));
        }

        // Thu hồi tất cả các token active cũ của session này trước khi tạo token mới
        revokeAccessTokens(session);

        String tokenId = jwtUtils.getClaimsFromToken(accessToken).getId();
        Date expirationDate = jwtUtils.getTokenExpiration(accessToken);
        SessionAccessToken sessionAccessToken = SessionAccessToken.builder()
                .session(session)
                .tokenId(tokenId)
                .isRevoked(false)
                .expiresAt(DateUtils.toLocalDateTime(expirationDate))
                .createdAt(LocalDateTime.now())
                .build();

        accessTokenRepository.save(sessionAccessToken);

        long ttlMillis = expirationDate.getTime() - System.currentTimeMillis();
        if (ttlMillis > 0) {
            userCachingService.cacheTokenStatus(tokenId, "ACTIVE", Duration.ofMillis(ttlMillis));
        }

        return accessToken;
    }

    @Override
    public String revokeAccessToken(UUID sessionId, String tokenId) {
        return null;
    }

    @Transactional
    @Override
    public void revokeSession(UserSession userSession) {
        if (userSession == null) {
            return;
        }

        userSession.setActiveStatus(ActiveStatus.DEACTIVE);
        userSession.setLastModifiedAt(LocalDateTime.now());
        userSessionRepository.save(userSession);
        revokeAccessTokens(userSession);
    }

    @Transactional
    @Override
    public void revokeSessionById(UUID sessionId) {
        UserSession userSession = userSessionRepository.findById(sessionId)
                .orElseThrow(() -> AuthException.of(ExceptionNotification.INVALID_SESSION_ID));
        revokeSession(userSession);
    }

    @Transactional
    @Override
    public void revokeAllSessionsByUser(UUID userId) {
        List<UserSession> sessions = userSessionRepository.findAllByUserId(userId);
        for (UserSession session : sessions) {
            revokeSession(session);
        }
    }

    @Transactional
    @Override
    public int revokeAllSessionsByDevice(UUID userId, UUID deviceId) {
        List<UserSession> activeSessions = userSessionRepository
                .findAllByUserIdAndDeviceIdAndActiveStatus(userId, deviceId, ActiveStatus.ACTIVE);
        for (UserSession session : activeSessions) {
            revokeSession(session);
            userCachingService.removeAccessTokenWhiteList(session);
        }
        return activeSessions.size();
    }

    @Override
    public UserSession findSessionByAccessTokenId(String accessTokenId) {
        SessionAccessToken sessionAccessToken = accessTokenRepository.findByTokenId(accessTokenId);

        if (sessionAccessToken == null || sessionAccessToken.getIsRevoked()) {
            throw AuthException.of(ExceptionNotification.REVOKED_ACCESS_TOKEN);
        }

        return Optional.ofNullable(sessionAccessToken.getSession())
                .orElseThrow(() -> AuthException.of(ExceptionNotification.INVALID_SESSION_ID));
    }

    @Transactional
    @Override
    public String refreshAccessToken(UserSession userSession) {
        revokeAccessTokens(userSession);
        userSession.setSessionToken(GeneralResources.generateRefreshToken());
        userSession.setLastUsedAt(LocalDateTime.now());
        userSessionRepository.save(userSession);
        return generateAccessToken(userSession);
    }

    @Override
    public Integer revokeAllActiveSessions() {
        var sessions = userSessionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE);
        if (sessions.isEmpty()) return 0;
        sessions.forEach(this::revokeSession);
        return sessions.size();
    }

    protected void revokeAccessTokens(UserSession userSession) {
        if (userSession.getId() == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_id_null"));
        }

        List<SessionAccessToken> toUpdateTokens = accessTokenRepository
                .findAllBySessionIdAndIsRevoked(userSession.getId(), Boolean.FALSE)
                .stream()
                .peek(accessToken -> {
                    accessToken.setIsRevoked(true);
                    accessToken.setRevokedAt(LocalDateTime.now());

                    long nowMillis = System.currentTimeMillis();
                    long expireMillis = accessToken.getExpiresAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                    long ttlMillis = expireMillis - nowMillis;
                    if (ttlMillis > 0) {
                        userCachingService.cacheTokenStatus(
                                accessToken.getTokenId(),
                                "REVOKED",
                                Duration.ofMillis(ttlMillis)
                        );
                    }
                })
                .toList();

        accessTokenRepository.saveAll(toUpdateTokens);
    }

    @Override
    public boolean isTokenRevoked(String tokenId, Date expiration) {
        if (tokenId == null) {
            return true;
        }

        // 1. Check in Redis
        String cachedStatus = userCachingService.getTokenStatus(tokenId);
        if (cachedStatus != null) {
            return "REVOKED".equals(cachedStatus);
        }

        // 2. Cache Miss: Query Database
        SessionAccessToken token = accessTokenRepository.findByTokenId(tokenId);
        boolean isRevoked = token == null || Boolean.TRUE.equals(token.getIsRevoked());

        // 3. Calculate TTL and Cache result
        long ttlMillis = expiration.getTime() - System.currentTimeMillis();

        if (ttlMillis > 0) {
            Duration ttl = Duration.ofMillis(ttlMillis);
            String status = isRevoked ? "REVOKED" : "ACTIVE";
            userCachingService.cacheTokenStatus(tokenId, status, ttl);
        }

        return isRevoked;
    }

    private boolean isValidUserSession(UserSession userSession) {
        if (userSession == null) {
            return false;
        }
        boolean isDeactive = ActiveStatus.DEACTIVE.equals(userSession.getActiveStatus());
        boolean isExpired = userSession.getExpireAt().isBefore(LocalDateTime.now());
        return !isDeactive && !isExpired;
    }
}
