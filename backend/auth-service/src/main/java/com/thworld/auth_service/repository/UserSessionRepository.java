package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Repository
public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {
    UserSession findBySessionToken(String sessionToken);

    UserSession findBySessionTokenAndActiveStatus(String sessionToken, ActiveStatus activeStatus);

    UserSession findByUserIdAndSessionToken(UUID userId, String sessionToken);

    List<UserSession> findAllByUserId(UUID userId);

    List<UserSession> findAllByActiveStatus(ActiveStatus activeStatus);

    List<UserSession> findAllByUserIdAndDeviceId(UUID userId, UUID deviceId);

    List<UserSession> findAllByUserIdAndDeviceIdAndActiveStatus(UUID userId, UUID deviceId, ActiveStatus activeStatus);

    List<UserSession> findAllByDeviceIdAndActiveStatus(UUID deviceId, ActiveStatus activeStatus);

    @Query("""
        SELECT DISTINCT s.device.id FROM UserSession s
            WHERE s.user.id = :userId AND s.device.id IS NOT NULL
                and s.activeStatus = :activeStatus AND s.expireAt >= :now
    """)
    Set<UUID> findActiveDeviceIdsByUserId(
            @org.springframework.data.repository.query.Param("userId") UUID userId,
            @org.springframework.data.repository.query.Param("activeStatus") ActiveStatus activeStatus,
            @org.springframework.data.repository.query.Param("now") LocalDateTime now
    );

    Boolean existsBySessionToken(String sessionToken);

    Boolean existsByUserId(UUID userId);

    Boolean existsByUserIdAndSessionToken(UUID userId, String sessionToken);

    Boolean existsByUserIdAndActiveStatus(UUID userId, ActiveStatus activeStatus);

    Boolean existsByUserIdIsAndActiveStatusIsAndExpireAtIsGreaterThanEqual(UUID userId, ActiveStatus activeStatus, LocalDateTime expireAt);

    Boolean existsByDeviceIdAndActiveStatusAndExpireAtAfter(UUID deviceId, ActiveStatus activeStatus, LocalDateTime now);

    void deleteByUserId(UUID userId);
}
