package com.thworld.common_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceResponse {
    private UUID templateId;
    private String templateCode;
    private String templateName;
    private String templateDescription;
    private boolean enabled;
    /*private boolean supportsInApp;
    private boolean supportsEmail;
    private boolean inAppEnabled;
    private boolean emailEnabled;*/
}
