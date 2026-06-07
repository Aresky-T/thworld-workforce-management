package com.thworld.auth_service.event.publisher;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.auth_service.event.PermissionUpdateEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoleApiPermissionEventPublisher {
    private static final String CHANNEL = "security:permissions:refresh";
    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    public void publish(PermissionUpdateEvent event) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            log.info("Transaction active. Registering post-commit synchronization to publish permission update event.");
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publishRaw(event);
                }
            });
        } else {
            publishRaw(event);
        }
    }

    private void publishRaw(PermissionUpdateEvent event) {
        try {
            String json = objectMapper.writeValueAsString(event);
            stringRedisTemplate.convertAndSend(CHANNEL, json);
            log.info("Published permission update event: {}", json);
        } catch (Exception e) {
            log.error("Failed to publish permission update event: {}", e.getMessage(), e);
        }
    }
}
