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
public class NotificationSsePayload {
    private UUID id;
    private String title;
    private String message;
    private String actionUrl;
    private String templateCode;
    private String entityType;
    private UUID entityId;
    private int priority;
    private String status;
    private LocalDateTime createdAt;
}
