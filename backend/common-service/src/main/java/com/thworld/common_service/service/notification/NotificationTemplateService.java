package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.NotificationTemplateFilter;
import com.thworld.common_service.dto.notification.NotificationTemplateRequest;
import com.thworld.common_service.dto.notification.NotificationTemplateResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface NotificationTemplateService {
    NotificationTemplateResponse createTemplate(NotificationTemplateRequest request);
    
    NotificationTemplateResponse updateTemplate(UUID id, NotificationTemplateRequest request);
    
    Page<NotificationTemplateResponse> getTemplates(NotificationTemplateFilter filter, Pageable pageable);
    
    NotificationTemplateResponse getTemplateById(UUID id);
    
    void deleteTemplate(UUID id);
}
