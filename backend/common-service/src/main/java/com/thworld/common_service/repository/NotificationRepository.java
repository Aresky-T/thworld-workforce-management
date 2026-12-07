package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Notification;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.NotificationStatus;
import com.thworld.common_service.enumerate.SenderType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;

import java.util.List;
import java.util.UUID;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    
    Page<Notification> findByReceiverIdOrderByCreatedAtDesc(UUID receiverId, Pageable pageable);
    
    Page<Notification> findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(UUID receiverId, Pageable pageable);

    Page<Notification> findByReceiverIdAndReadAtIsNullAndReceiverGroupCodeIsOrderByCreatedAtDesc(UUID receiverId, String receiverGroupCode, Pageable pageable);

    long countByReceiverIdAndSeenAtIsNull(UUID receiverId);
    
    long countByReceiverIdAndReadAtIsNull(UUID receiverId);
    
    List<Notification> findByReceiverIdAndSeenAtIsNull(UUID receiverId);

    List<Notification> findByReceiverIdAndSeenAtIsNullAndReceiverGroupCodeIs(UUID receiverId, String groupCode);

    Page<Notification> findByReceiverIdAndSenderTypeInOrderByCreatedAtDesc(UUID receiverId, Collection<SenderType> senderTypes, Pageable pageable);

    Page<Notification> findByReceiverIdAndReadAtIsNullAndSenderTypeInOrderByCreatedAtDesc(UUID receiverId, Collection<SenderType> senderTypes, Pageable pageable);
    
    @Query("SELECT n FROM Notification n WHERE n.template.entityType = :entityType AND n.entityId = :entityId AND n.status = :status")
    List<Notification> findAllByEntityTypeAndEntityIdAndStatus(
            @Param("entityType") EntityType entityType,
            @Param("entityId") UUID entityId,
            @Param("status") NotificationStatus status
    );

    @Query("SELECT n FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.status = :status ORDER BY n.createdAt DESC")
    Page<Notification> findByReceiverIdAndGroupCodeOrNullAndStatus(
            @Param("userId") UUID userId,
            @Param("groupCode") String groupCode,
            @Param("status") NotificationStatus status,
            Pageable pageable
    );

    @Query("SELECT n FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.status = :status AND n.readAt IS NULL " +
            "ORDER BY n.createdAt DESC")
    Page<Notification> findByReceiverIdAndGroupCodeOrNullAndStatusAndReadAtIsNull(
            @Param("userId") UUID userId,
            @Param("groupCode") String groupCode,
            @Param("status") NotificationStatus status,
            Pageable pageable
    );

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.seenAt IS NULL")
    long countUnseenByUserAndGroup(UUID userId, String groupCode);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.readAt IS NULL")
    long countUnreadByUserAndGroup(UUID userId, String groupCode);

    @Query("SELECT n FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.seenAt IS NULL")
    List<Notification> findUnseenByUserAndGroup(@Param("userId") UUID userId, @Param("groupCode") String groupCode);

    @Query("SELECT n FROM Notification n WHERE n.receiverId = :userId " +
            "AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode) " +
            "AND n.readAt IS NULL ORDER BY n.createdAt DESC")
    List<Notification> findUnreadByUserAndGroup(@Param("userId") UUID userId, @Param("groupCode") String groupCode);

    @Modifying(clearAutomatically = true)
    @Query("UPDATE Notification n SET n.seenAt = :now WHERE n.receiverId = :userId AND n.seenAt IS NULL")
    void bulkMarkAllSeenByUser(@Param("userId") UUID userId, @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true)
    @Query("""
        UPDATE Notification n SET n.seenAt = :now
            WHERE n.receiverId = :userId
                AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode)
                AND n.seenAt IS NULL
    """)
    void bulkMarkAllSeenByUserAndGroup(
            @Param("userId") UUID userId,
            @Param("groupCode") String groupCode,
            @Param("now") LocalDateTime now
    );

    @Modifying(clearAutomatically = true)
    @Query("""
        UPDATE Notification n SET n.readAt = :now, n.seenAt = COALESCE(n.seenAt, :now)
            WHERE n.receiverId = :userId AND n.readAt IS NULL
    """)
    void bulkMarkAllReadByUser(@Param("userId") UUID userId, @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true)
    @Query("""
        UPDATE Notification n SET n.readAt = :now, n.seenAt = COALESCE(n.seenAt, :now)
            WHERE n.receiverId = :userId
                AND (n.receiverGroupCode IS NULL OR n.receiverGroupCode = :groupCode)
                AND n.readAt IS NULL
    """)
    void bulkMarkAllReadByUserAndGroup(
            @Param("userId") UUID userId,
            @Param("groupCode") String groupCode,
            @Param("now") LocalDateTime now
    );
}
