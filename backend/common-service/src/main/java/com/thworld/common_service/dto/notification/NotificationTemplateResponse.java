package com.thworld.common_service.dto.notification;

import com.thworld.common_service.entity.GroupNotificationPermission;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.enumerate.NotificationPermissionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationTemplateResponse {
    private UUID id;
    private String code;
    private String name;
    private String description;
    private String titleTemplate;
    private String bodyTemplate;
    private String entityType;
    private String actionUrlTemplate;
    private boolean supportsInApp;
    private boolean supportsEmail;
    private String scope;
    private List<String> keywords;
    private LocalDateTime createdAt;
    private LocalDateTime modifiedAt;
    private List<Permission> permissions;

    public static NotificationTemplateResponse fromEntity(
            NotificationTemplate template, List<String> keywords, List<GroupNotificationPermission> permissions
    ) {
        List<Permission> permissionsResponse = (permissions == null || permissions.isEmpty()) ? Collections.emptyList()
                : permissions.stream().map(p -> Permission.fromEntity(template, p)).toList();

        return NotificationTemplateResponse.builder()
                .id(template.getId())
                .code(template.getCode())
                .name(template.getName())
                .description(template.getDescription())
                .titleTemplate(template.getTitleTemplate())
                .bodyTemplate(template.getBodyTemplate())
                .entityType(template.getEntityType() != null ? template.getEntityType().getId() : null)
                .actionUrlTemplate(template.getActionUrlTemplate())
                .supportsInApp(template.getSupportsInApp())
                .supportsEmail(template.getSupportsEmail())
                .scope(template.getScope() != null ? template.getScope().getId() : null)
                .keywords(keywords)
                .createdAt(template.getCreatedAt())
                .modifiedAt(template.getModifiedAt())
                .permissions(permissionsResponse)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Permission {
        private UUID id;
        private String groupCode;
        private UUID templateId;
        private String templateCode;
        private String templateName;
        private NotificationPermissionType permissionType;

        public static Permission fromEntity(NotificationTemplate template, GroupNotificationPermission entity) {
            return Permission.builder()
                    .id(entity.getId())
                    .groupCode(entity.getGroupCode())
                    .templateId(template.getId())
                    .templateCode(template.getCode())
                    .templateName(template.getName())
                    .permissionType(entity.getPermissionType())
                    .build();
        }
    }
}
