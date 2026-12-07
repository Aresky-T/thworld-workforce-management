package com.thworld.common_service.dto.notification;

import lombok.Data;

@Data
public class NotificationTemplateFilter {
    private String code;
    private String name;
    private String entityType;
    private String actionUrlTemplate;
}
