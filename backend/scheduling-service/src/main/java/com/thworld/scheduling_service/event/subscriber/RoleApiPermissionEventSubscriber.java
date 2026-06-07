package com.thworld.scheduling_service.event.subscriber;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.scheduling_service.event.PermissionUpdateEvent;
import com.thworld.scheduling_service.security.DynamicSecurityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
public class RoleApiPermissionEventSubscriber implements MessageListener {
    private static final String SERVICE = "SCHEDULING_SERVICE";
    private final DynamicSecurityService dynamicSecurityService;
    private final ObjectMapper objectMapper;

    @Transactional
    @Override
    public void onMessage(Message message, byte @Nullable [] pattern) {
        try {
            PermissionUpdateEvent event = objectMapper.readValue(message.getBody(), PermissionUpdateEvent.class);
            log.info("Received security cache refresh event: {}", event);
            String serviceCode = event.getServiceCode();
            if ("ALL".equals(serviceCode) || SERVICE.equals(serviceCode)) {
                dynamicSecurityService.refreshPermissionCache();
                log.info("Local security permission cache refreshed successfully!");
                return;
            }
            log.warn("Received unexpected service code: {}", event.getServiceCode());
        } catch (Exception e) {
            log.error("Failed to process permission change event: {}", e.getMessage());
        }
    }
}
