package com.thworld.common_service.event.subscriber;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.dto.notification.RedisNotificationWithdrawMessage;
import com.thworld.common_service.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventHandler implements MessageListener {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @Override
    public void onMessage(@NonNull Message message, byte @Nullable [] pattern) {
        String channel = new String(message.getChannel());
        byte[] body = message.getBody();
        log.info("Received Redis pub/sub message on channel: {}", channel);

        try {
            if ("notification:create".equals(channel)) {
                RedisNotificationMessage createMsg = objectMapper.readValue(body, RedisNotificationMessage.class);
                notificationService.createNotifications(createMsg);
            } else if ("notification:withdraw".equals(channel)) {
                RedisNotificationWithdrawMessage withdrawMsg = objectMapper.readValue(body, RedisNotificationWithdrawMessage.class);
                notificationService.withdrawNotifications(withdrawMsg);
            } else {
                log.warn("Unknown channel message received: {}", channel);
            }
        } catch (Exception e) {
            log.error("Failed to process notification Redis message on channel {}: {}", channel, e.getMessage(), e);
        }
    }
}
