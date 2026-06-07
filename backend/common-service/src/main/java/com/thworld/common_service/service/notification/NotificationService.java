package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface NotificationService {
    void createNotifications(RedisNotificationMessage message);
    
    void withdrawNotifications(RedisNotificationWithdrawMessage message);
    
    void markSeen(UUID notificationId, UUID userId);

    long markSeen(List<UUID> notificationIds, UUID userId);

    void markAllSeen(UUID userId);
    
    void markRead(UUID notificationId, UUID userId);
    
    void markAllRead(UUID userId);
    
    void deleteNotification(UUID notificationId, UUID userId);
    
    Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, Pageable pageable);
    
    long getUnseenCount(UUID userId);
    
    long getUnreadCount(UUID userId);
    
    List<NotificationPreferenceResponse> getPreferences(UUID userId);
    
    void updatePreferences(UUID userId, List<UpdatePreferenceRequest> requests);
}
