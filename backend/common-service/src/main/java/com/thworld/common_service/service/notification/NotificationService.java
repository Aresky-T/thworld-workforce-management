package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.*;
import com.thworld.common_service.enumerate.SenderType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface NotificationService {
    void createNotifications(RedisNotificationMessage message);

    void createNotificationsVer2(RedisNotificationMessage message);

    void withdrawNotifications(RedisNotificationWithdrawMessage message);
    
    void markSeen(UUID notificationId, UUID userId);

    long markSeen(List<UUID> notificationIds, UUID userId);

    void markAllSeen(UUID userId);

    void markAllSeen(UUID userId, String groupCode);

    void markRead(UUID notificationId, UUID userId);
    
    void markAllRead(UUID userId);

    void markAllRead(UUID userId, String groupCode);

    void deleteNotification(UUID notificationId, UUID userId);
    
    Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, Pageable pageable);

    Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, List<SenderType> senderTypes, Pageable pageable);

    Page<NotificationResponse> getNotifications(UUID userId, String groupCode, boolean unreadOnly, Pageable pageable);

    long getUnseenCount(UUID userId);

    long getUnseenCount(UUID userId, String groupCode);
    
    long getUnreadCount(UUID userId);

    long getUnreadCount(UUID userId, String groupCode);
    
    List<NotificationPreferenceResponse> getPreferences(UUID userId, String groupCode);
    
    void updatePreferences(UUID userId, List<UpdatePreferenceRequest> requests);

    void updatePreferences(UUID userId, String groupCode, List<UpdatePreferenceRequest> requests);
}
