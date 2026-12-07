package com.thworld.common_service.dto.notification;

import com.thworld.common_service.enumerate.NotificationPermissionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchGroupNotificationPermissionRequest {
    private String groupCode;
    private List<PermissionItem> permissions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PermissionItem {
        private String templateCode;
        private NotificationPermissionType permissionType;
    }
}
