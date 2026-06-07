package com.thworld.common_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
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
    private List<String> keywords;
    private LocalDateTime createdAt;
    private LocalDateTime modifiedAt;
}
