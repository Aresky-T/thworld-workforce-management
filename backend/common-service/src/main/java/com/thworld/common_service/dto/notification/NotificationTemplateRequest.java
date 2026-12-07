package com.thworld.common_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationTemplateRequest {
    private String code;
    private String name;
    private String description;
    private String titleTemplate;
    private String bodyTemplate;
    private String entityType; // SCHEDULE / SHIFT / LEAVE_REQUEST / ...
    private String actionUrlTemplate;
    private String scope;
    private boolean supportsInApp;
    private boolean supportsEmail;
    private List<String> keywords;
    private List<PermissionRequest> permissions;

    @Data
    public static class PermissionRequest {
        private String groupCode;
        private String permissionType;
    }
}
