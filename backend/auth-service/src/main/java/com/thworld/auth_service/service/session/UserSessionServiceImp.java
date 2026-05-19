package com.thworld.auth_service.service.session;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.entity.SessionAccessToken;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.repository.SessionAccessTokenRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.util.DateUtils;
import com.thworld.auth_service.util.GeneralResources;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class UserSessionServiceImp implements UserSessionService {

    private final UserSessionRepository userSessionRepository;
    private final SessionAccessTokenRepository accessTokenRepository;
    private final JwtUtils jwtUtils;

    @Override
    public UserSession createSession(User user) {
        boolean exists = userSessionRepository.existsByUserIdIsAndActiveStatusIsAndExpireAtIsGreaterThanEqual(
                user.getId(), ActiveStatus.ACTIVE, LocalDateTime.now());

        if (exists) {
            throw new AuthException(ExceptionNotification.USER_SESSION_ALREADY_EXISTS);
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expireAt = now.plusDays(1);
        UserSession userSession = UserSession.builder()
                .user(user)
                .role(user.getGroups().getFirst().getCode())
                .activeStatus(ActiveStatus.ACTIVE)
                .sessionToken(GeneralResources.generateRefreshToken())
                .loginAt(now)
                .expireAt(expireAt)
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
    public boolean existsSessionByUserIdAndSessionToken(UUID userId, String sessionToken) {
        return userSessionRepository.existsByUserIdAndSessionToken(userId, sessionToken);
    }

    @Override
    public String generateAccessToken(UserSession session) {
        return generateAccessToken(session, session.getUser());
    }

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
            throw new AuthException("Invalid or expired session");
        }

        String tokenId = jwtUtils.getClaimsFromToken(accessToken).getId();
        SessionAccessToken sessionAccessToken = SessionAccessToken.builder()
                .session(session)
                .tokenId(tokenId)
                .isRevoked(false)
                .expiresAt(DateUtils.toLocalDateTime(jwtUtils.getTokenExpiration(accessToken)))
                .createdAt(LocalDateTime.now())
                .build();

        accessTokenRepository.save(sessionAccessToken);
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
                .orElseThrow(() -> new AuthException(ExceptionNotification.INVALID_SESSION_ID));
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

    @Override
    public UserSession findSessionByAccessTokenId(String accessTokenId) {
        SessionAccessToken sessionAccessToken = accessTokenRepository.findByTokenId(accessTokenId);

        if (sessionAccessToken == null || sessionAccessToken.getIsRevoked()) {
            throw new AuthException(ExceptionNotification.REVOKED_ACCESS_TOKEN);
        }

        return Optional.ofNullable(sessionAccessToken.getSession())
                .orElseThrow(() -> new AuthException(ExceptionNotification.INVALID_SESSION_ID));
    }

    @Override
    public String refreshAccessToken(UserSession userSession) {
        revokeAccessTokens(userSession);
        String accessToken = generateAccessToken(userSession);
        userSessionRepository.save(userSession);
        return accessToken;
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
            throw new AuthException("Session ID is null!");
        }

        List<SessionAccessToken> toUpdateTokens = accessTokenRepository
                .findAllBySessionIdAndIsRevoked(userSession.getId(), Boolean.FALSE)
                .stream()
                .peek(accessToken -> {
                    accessToken.setIsRevoked(true);
                    accessToken.setRevokedAt(LocalDateTime.now());
                })
                .toList();

        accessTokenRepository.saveAll(toUpdateTokens);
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
