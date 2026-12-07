package com.thworld.common_service.event.processor;

import com.thworld.common_service.event.handler.SchedulingEventHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
public class SchedulingEventProcessor {
    private static final Duration DEDUP_TTL = Duration.ofMinutes(5);
    private final Map<String, SchedulingEventHandler> handlers;
    private final StringRedisTemplate stringRedisTemplate;

    public SchedulingEventProcessor(
            List<SchedulingEventHandler> handlerList,
            StringRedisTemplate stringRedisTemplate
    ) {
        this.handlers = handlerList.stream().collect(Collectors.toMap(SchedulingEventHandler::getEventName, Function.identity()));
        this.stringRedisTemplate = stringRedisTemplate;
    }

    public void process(String eventName, byte[] body) {
        SchedulingEventHandler handler = handlers.get(eventName);
        if (handler == null) {
            log.warn("No handler registered for event type: {}", eventName);
            return;
        }

        // Distributed Deduplication Lock: Đảm bảo chỉ 1 instance xử lý sự kiện này
        String payloadHash = DigestUtils.md5DigestAsHex(body);
        String lockKey = "lock:event:scheduling:" + eventName + ":" + payloadHash;
        Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(lockKey, "1", DEDUP_TTL);

        if (Boolean.FALSE.equals(acquired)) {
            log.debug("Event {} (hash={}) is already being processed by another instance. Skipping.", eventName, payloadHash);
            return;
        }

        try {
            handler.handle(body);
        } catch (Exception e) {
            // Log the raw payload for troubleshooting/retry mechanism
            stringRedisTemplate.delete(lockKey);
            log.error("Error executing handler for event {}. Raw payload: {}. Error: {}",
                    eventName, new String(body), e.getMessage(), e);
        }
    }
}
