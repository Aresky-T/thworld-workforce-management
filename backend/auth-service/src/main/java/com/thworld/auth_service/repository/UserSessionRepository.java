package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.UUID;

public interface UserSessionRepository extends R2dbcRepository<UserSession, UUID> {
    Flux<UserSession> findAllByUserId(UUID userId);
    Mono<UserSession> findBySessionToken(String sessionToken);
    Mono<UserSession> findBySessionTokenAndActiveStatus(String sessionToken, ActiveStatus activeStatus);
    Mono<UserSession> findByUserIdAndSessionToken(UUID userId, String sessionToken);
    Mono<Boolean> existsBySessionToken(String sessionToken);
    Mono<Boolean> existsByUserIdAndSessionToken(UUID userId, String sessionToken);
    Mono<Boolean> existsByUserIdAndActiveStatus(UUID userId, ActiveStatus activeStatus);
    Mono<Boolean> existsByUserIdIsAndActiveStatusIsAndExpireAtIsGreaterThanEqual(UUID userId, ActiveStatus activeStatus, LocalDateTime expireAt);
}
