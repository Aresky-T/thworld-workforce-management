package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Notification;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.NotificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    
    Page<Notification> findByReceiverIdOrderByCreatedAtDesc(UUID receiverId, Pageable pageable);
    
    Page<Notification> findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(UUID receiverId, Pageable pageable);
    
    long countByReceiverIdAndSeenAtIsNull(UUID receiverId);
    
    long countByReceiverIdAndReadAtIsNull(UUID receiverId);
    
    List<Notification> findByReceiverIdAndSeenAtIsNull(UUID receiverId);
    
    @Query("SELECT n FROM Notification n WHERE n.template.entityType = :entityType AND n.entityId = :entityId AND n.status = :status")
    List<Notification> findAllByEntityTypeAndEntityIdAndStatus(
            @Param("entityType") EntityType entityType,
            @Param("entityId") UUID entityId,
            @Param("status") NotificationStatus status
    );
}
