package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.SessionAccessToken;
import org.springframework.data.r2dbc.repository.R2dbcRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface SessionAccessTokenRepository extends R2dbcRepository<SessionAccessToken, UUID> {
    Flux<SessionAccessToken> findAllBySessionId(UUID sessionId);
    Mono<SessionAccessToken> findByTokenId(String tokenId);
    Mono<Boolean> existsByTokenId(String tokenId);
}
