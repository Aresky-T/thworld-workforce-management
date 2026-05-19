package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.SessionAccessToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SessionAccessTokenRepository extends JpaRepository<SessionAccessToken, UUID>, JpaSpecificationExecutor<SessionAccessToken> {
    List<SessionAccessToken> findAllBySessionId(UUID sessionId);
    List<SessionAccessToken> findAllBySessionIdAndIsRevoked(UUID sessionId, Boolean isRevoked);
    SessionAccessToken findByTokenId(String tokenId);
    Boolean existsByTokenId(String tokenId);
}
