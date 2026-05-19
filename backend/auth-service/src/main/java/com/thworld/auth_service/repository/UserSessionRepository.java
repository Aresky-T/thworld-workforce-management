package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {
    List<UserSession> findAllByUserId(UUID userId);
    List<UserSession> findAllByActiveStatus(ActiveStatus activeStatus);
    UserSession findBySessionToken(String sessionToken);
    UserSession findBySessionTokenAndActiveStatus(String sessionToken, ActiveStatus activeStatus);
    UserSession findByUserIdAndSessionToken(UUID userId, String sessionToken);
    Boolean existsBySessionToken(String sessionToken);
    Boolean existsByUserIdAndSessionToken(UUID userId, String sessionToken);
    Boolean existsByUserIdAndActiveStatus(UUID userId, ActiveStatus activeStatus);

    Boolean existsByUserIdIsAndActiveStatusIsAndExpireAtIsGreaterThanEqual(UUID userId, ActiveStatus activeStatus, LocalDateTime expireAt);
}
