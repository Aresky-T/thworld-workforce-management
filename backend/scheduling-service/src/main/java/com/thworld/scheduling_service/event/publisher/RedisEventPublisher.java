package com.thworld.scheduling_service.event.publisher;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.scheduling_service.event.RedisPublishableEvent;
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

    /**
     * Publish event an toàn với transaction: <br/>
     * - Nếu đang trong transaction → đợi afterCommit mới publish <br/>
     * - Nếu không có transaction → publish ngay
     */
    public <T extends RedisPublishableEvent> void publish(T event) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            log.debug("Transaction active. Deferring publish of [{}] to afterCommit.",
                    event.getClass().getSimpleName());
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
        try {
            String eventJson = objectMapper.writeValueAsString(event);
            stringRedisTemplate.convertAndSend(event.getChannel(), eventJson);
            log.info("Published [{}] to channel [{}]", eventName, event.getChannel());
        } catch (Exception e) {
            log.error("Failed to publish [{}] to channel [{}]: {}",
                    eventName, event.getChannel(), e.getMessage(), e);
        }
    }
}
