package com.thworld.common_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private UUID id;
    private UUID receiverId;
    private String title;
    private String message;
    private String actionUrl;
    private String entityType;
    private UUID entityId;
    private String senderType;
    private UUID senderId;
    private String senderName;
    private String senderAvatarUrl;
    private String groupKey;
    private int priority;
    private String status;
    private LocalDateTime seenAt;
    private LocalDateTime readAt;
    private LocalDateTime createdAt;
    
    public boolean getIsNew() {
        return this.seenAt == null;
    }
    
    public boolean getIsRead() {
        return this.readAt != null;
    }
}
