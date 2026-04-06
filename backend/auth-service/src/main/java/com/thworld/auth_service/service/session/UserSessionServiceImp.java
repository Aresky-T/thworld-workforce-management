package com.thworld.auth_service.service.session;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.entity.SessionAccessToken;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.jwt.JwtUtils;
import com.thworld.auth_service.repository.SessionAccessTokenRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.util.DateUtils;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.common_service.proto.user.v1.User;
import lombok.RequiredArgsConstructor;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.reactive.TransactionalOperator;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserSessionServiceImp implements UserSessionService {

    private final UserSessionRepository userSessionRepository;
    private final SessionAccessTokenRepository accessTokenRepository;
    private final DatabaseClient databaseClient;
    private final TransactionalOperator transactionalOperator;
    private final JwtUtils jwtUtils;

    @Override
    public Mono<UserSession> createSession(UUID userId, String username, String email, String role) {
        Mono<UserSession> userSessionMono = Mono.defer(() -> Mono.fromCallable(() -> {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime expireAt = now.plusDays(1);
            return UserSession.builder()
                    .userId(userId)
                    .role(role)
                    .activeStatus(ActiveStatus.ACTIVE)
                    .sessionToken(GeneralResources.generateRefreshToken())
                    .loginAt(now)
                    .expireAt(expireAt)
                    .createdAt(now)
                    .lastModifiedAt(null)
                    .lastUsedAt(now)
                    .build();
        }));

        return userSessionRepository.existsByUserIdIsAndActiveStatusIsAndExpireAtIsGreaterThanEqual(userId, ActiveStatus.ACTIVE, LocalDateTime.now())
                .flatMap(exists -> {
                    if (exists) {
                        return Mono.error(new AuthException(ExceptionNotification.USER_SESSION_ALREADY_EXISTS));
                    }

                    return userSessionMono.flatMap(userSessionRepository::save);
                });
    }

    @Override
    public Mono<UserSession> findSessionBySessionToken(String sessionToken) {
        return userSessionRepository.findBySessionTokenAndActiveStatus(sessionToken, ActiveStatus.ACTIVE);
    }

    @Override
    public Flux<UserSession> findAllSessionsByUserId(UUID userId) {
        return userSessionRepository.findAllByUserId(userId);
    }

    @Override
    public Mono<Boolean> existsSessionBySessionToken(String sessionToken) {
        return userSessionRepository.existsBySessionToken(sessionToken);
    }

    @Override
    public Mono<Boolean> existsSessionByUserIdAndSessionToken(UUID userId, String sessionToken) {
        return userSessionRepository.existsByUserIdAndSessionToken(userId, sessionToken);
    }

    @Override
    public Mono<String> generateAccessToken(UserSession session) {
        Mono<String> accessTokenMono = Mono.defer(() -> Mono.fromCallable(() -> {
            Map<String, Object> props = new HashMap<>();
            props.put("userId", session.getUserId());
            props.put("role", session.getRole());
            return jwtUtils.generateToken(props);
        }));

        return validateSessionAndGenerateAccessToken(session, accessTokenMono);
    }

    @Override
    public Mono<String> generateAccessToken(UserSession session, User user) {
        Mono<String> accessTokenMono = Mono.defer(() -> Mono.fromCallable(() -> {
            Map<String, Object> props = new HashMap<>();
            props.put("sub", user.getUsername());
            props.put("userId", session.getUserId());
            props.put("email", user.getEmail().getValue());
            props.put("role", session.getRole());
            return jwtUtils.generateToken(props);
        }));

        return validateSessionAndGenerateAccessToken(session, accessTokenMono);
    }

    private Mono<String> validateSessionAndGenerateAccessToken(UserSession session, Mono<String> accessTokenMono) {
        return isValidUserSession(session)
                .flatMap(validSession -> accessTokenMono.subscribeOn(Schedulers.boundedElastic()))
                .flatMap(accessToken -> {
                    String tokenId = jwtUtils.getClaimsFromToken(accessToken).getId();
                    SessionAccessToken sessionAccessToken = SessionAccessToken.builder()
                            .sessionId(session.getId())
                            .tokenId(tokenId)
                            .isRevoked(false)
                            .expiresAt(DateUtils.toLocalDateTime(jwtUtils.getTokenExpiration(accessToken)))
                            .createdAt(LocalDateTime.now())
                            .build();

                    return accessTokenRepository.save(sessionAccessToken)
                            .thenReturn(accessToken);
                })
                .onErrorMap(err -> new AuthException(err.getMessage()));
    }

    @Override
    public Mono<String> revokeAccessToken(UUID sessionId, String tokenId) {
        return null;
    }

    @Transactional
    @Override
    public Mono<Void> revokeSession(UserSession userSession) {
        return Mono.justOrEmpty(userSession)
                .doOnNext(ss -> {
                    ss.setActiveStatus(ActiveStatus.DEACTIVE);
                    ss.setLastModifiedAt(LocalDateTime.now());
                })
                .flatMap(userSessionRepository::save)
                .flatMap(this::revokeAccessTokens)
                .as(transactionalOperator::transactional);
    }

    @Override
    public Mono<Void> revokeSessionById(UUID sessionId) {
        return userSessionRepository.findById(sessionId)
                .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.INVALID_SESSION_ID)))
                .flatMap(this::revokeSession);
    }

    @Override
    public Mono<Void> revokeAllSessionsByUser(UUID userId) {
        return userSessionRepository.findAllByUserId(userId)
                .flatMap(this::revokeSession)
                .then();
    }

    @Override
    public Mono<UserSession> findSessionByAccessTokenId(String accessTokenId) {
        return accessTokenRepository.findByTokenId(accessTokenId)
                .filter(asToken -> !asToken.getIsRevoked())
                .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.REVOKED_ACCESS_TOKEN)))
                .map(SessionAccessToken::getSessionId)
                .flatMap(userSessionRepository::findById);
    }

    @Override
    public Mono<String> refreshAccessToken(UserSession userSession) {
        return generateAccessToken(userSession)
                .flatMap(accessToken -> {
                    return userSessionRepository.save(userSession)
                            .thenReturn(accessToken);
                });
    }

    private Mono<Void> revokeAccessTokens(UserSession userSession) {
        return Mono.justOrEmpty(userSession.getId())
                .switchIfEmpty(Mono.error(new AuthException("Session ID is null!")))
                .flatMapMany(accessTokenRepository::findAllBySessionId)
                .filter(asToken -> !asToken.getIsRevoked())
                .doOnNext(asToken -> {
                    asToken.setIsRevoked(true);
                    asToken.setRevokedAt(LocalDateTime.now());
                })
                .flatMap(accessTokenRepository::save)
                .then()
                .onErrorResume(err -> Mono.error(new AuthException(err.getMessage())));
    }

    private Mono<Boolean> isValidUserSession(UserSession userSession) {
        return Mono.justOrEmpty(userSession)
                .map(session -> {
                    boolean isDeactive = ActiveStatus.DEACTIVE.equals(session.getActiveStatus());
                    boolean isExpired = session.getExpireAt().isBefore(LocalDateTime.now());
                    return !isDeactive && !isExpired;
                });
    }
}
