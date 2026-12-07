package com.thworld.common_service.event.publisher;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.event.RedisPublishableEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@RequiredArgsConstructor
public class RedisEventPublisher {
    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    public <T extends RedisPublishableEvent> void publish(T event) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            log.debug("Transaction active. Deferring publish of [{}] to afterCommit.", event.getClass().getSimpleName());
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

    private <T extends RedisPublishableEvent> void publishRaw(T event) {
        String eventName = event.getClass().getSimpleName();
        String eventChannel = event.getChannel();
        try {
            stringRedisTemplate.convertAndSend(eventChannel, objectMapper.writeValueAsString(event));
            log.info("Published [{}] to channel [{}]", eventName, eventChannel);
        } catch (Exception e) {
            log.error("Failed to publish [{}] to channel [{}]: {}", eventName, eventChannel, e.getMessage(), e);
        }
    }
}
