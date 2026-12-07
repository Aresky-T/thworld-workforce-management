package com.thworld.common_service.dto.notification;

import com.thworld.common_service.enumerate.NotificationPermissionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupNotificationPermissionDTO {
    private UUID id;
    private String groupCode;
    private UUID templateId;
    private String templateCode;
    private String templateName;
    private NotificationPermissionType permissionType;
}
