package com.thworld.common_service.repository;

import com.thworld.common_service.entity.NotificationPreference;
import com.thworld.common_service.enumerate.Channel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, NotificationPreference.NotificationPreferenceId> {
    
    @Query("SELECT p FROM NotificationPreference p WHERE p.id.userId = :userId")
    List<NotificationPreference> findByUserId(@Param("userId") UUID userId);
    
    @Query("SELECT p FROM NotificationPreference p WHERE p.id.userId = :userId AND p.id.templateId = :templateId")
    List<NotificationPreference> findByUserIdAndTemplateId(@Param("userId") UUID userId, @Param("templateId") UUID templateId);
    
    @Query("SELECT p FROM NotificationPreference p WHERE p.id.userId = :userId AND p.id.templateId = :templateId AND p.id.channel = :channel")
    Optional<NotificationPreference> findByUserIdAndTemplateIdAndChannel(
            @Param("userId") UUID userId,
            @Param("templateId") UUID templateId,
            @Param("channel") Channel channel
    );
}
