package com.thworld.common_service.dto.notification;

import com.thworld.common_service.enumerate.NotificationPermissionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupNotificationPermissionRequest {
    private String groupCode;
    private String templateCode;
    private NotificationPermissionType permissionType;
}
