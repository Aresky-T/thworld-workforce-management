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
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.DigestUtils;

import java.time.Duration;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventHandler implements MessageListener {

    private static final Duration DEDUP_TTL = Duration.ofMinutes(5);

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate stringRedisTemplate;

    @Override
    public void onMessage(@NonNull Message message, byte @Nullable [] pattern) {
        String channel = new String(message.getChannel());
        byte[] body = message.getBody();
        log.info("Received Redis pub/sub message on channel: {}", channel);

        if (!"notification:create".equals(channel) && !"notification:withdraw".equals(channel)) {
            log.warn("Unknown channel message received: {}", channel);
            return;
        }

        // Distributed Deduplication Lock: Đảm bảo chỉ 1 instance xử lý sự kiện này khi chạy multi-instance
        String payloadHash = DigestUtils.md5DigestAsHex(body);
        String lockKey = "lock:event:" + channel + ":" + payloadHash;

        Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(lockKey, "1", DEDUP_TTL);
        if (Boolean.FALSE.equals(acquired)) {
            log.debug("Notification event on channel {} already processed by another instance, skipping", channel);
            return;
        }

        try {
            if ("notification:create".equals(channel)) {
                RedisNotificationMessage createMsg = objectMapper.readValue(body, RedisNotificationMessage.class);
                notificationService.createNotificationsVer2(createMsg);
            } else {
                RedisNotificationWithdrawMessage withdrawMsg = objectMapper.readValue(body, RedisNotificationWithdrawMessage.class);
                notificationService.withdrawNotifications(withdrawMsg);
            }
        } catch (Exception e) {
            // Mở khóa nếu xử lý lỗi để có thể retry
            stringRedisTemplate.delete(lockKey);
            log.error("Failed to process notification Redis message on channel {}: {}", channel, e.getMessage(), e);
        }
    }
}
