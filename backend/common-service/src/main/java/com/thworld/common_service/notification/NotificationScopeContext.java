package com.thworld.common_service.notification;

import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.entity.Staff;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class NotificationScopeContext {
    private NotificationTemplate template;
    private Staff sender;
    private List<Staff> receivers;

    public static NotificationScopeContext from(
            RedisNotificationMessage message,
            NotificationTemplate template
    ) {
        return NotificationScopeContext.builder()
                .template(template)
                .sender(message.getSender())
                .receivers(message.getReceivers())
                .build();
    }
}
