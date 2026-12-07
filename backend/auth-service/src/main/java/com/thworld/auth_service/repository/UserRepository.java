package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.jpa.repository.EntityGraph;
// import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends SoftDeleteRepository<User, UUID>, JpaSpecificationExecutor<User> {

    @EntityGraph(attributePaths = {"userGroupMappings", "userGroupMappings.group"})
    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    List<User> findByStatus(ActiveStatus status);

    boolean existsByUsername(@NotNull(message = "Required username") String username);

    boolean existsByEmail(@NotNull(message = "Required email") String email);

    List<User> findAllByIdIn(Collection<UUID> ids);

    @Query(value = """
        select distinct u from User u 
            join u.userGroupMappings ugm join ugm.group gr
            where u.deletedAt is null and gr.code = :groupCode
    """)
    List<User> findAllByGroupCode(@Param("groupCode") String groupCode);

    @Query(value = """
        select distinct u from User u 
            join u.userGroupMappings ugm join ugm.group gr
            where u.deletedAt is null and gr.code in :groupCodes
    """)
    List<User> findAllByGroupCodes(@Param("groupCodes") List<String> groupCodes);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE User u
        SET u.failedLoginAttempts = CASE
                WHEN u.lastFailedLoginAt IS NULL OR u.lastFailedLoginAt < :resetThreshold THEN 1
                ELSE u.failedLoginAttempts + 1
            END,
            u.lastFailedLoginAt = :now,
            u.lockedUntil = CASE
                WHEN (CASE WHEN u.lastFailedLoginAt IS NULL OR u.lastFailedLoginAt < :resetThreshold THEN 1 ELSE u.failedLoginAttempts + 1 END) >= :maxAttempts
                THEN :lockUntil
                ELSE u.lockedUntil
            END
        WHERE u.id = :userId
    """)
    void recordFailedLoginAttempt(
            @Param("userId") UUID userId,
            @Param("now") LocalDateTime now,
            @Param("resetThreshold") LocalDateTime resetThreshold,
            @Param("maxAttempts") int maxAttempts,
            @Param("lockUntil") LocalDateTime lockUntil
    );
}
