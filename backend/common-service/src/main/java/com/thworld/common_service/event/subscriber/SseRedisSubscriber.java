package com.thworld.common_service.event.subscriber;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.SseEvent;
import com.thworld.common_service.sse.event.CustomSseEvent;
import com.thworld.common_service.sse.registry.ReactiveSseEmitterRegistry;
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
public class SseRedisSubscriber implements MessageListener {

    private final ReactiveSseEmitterRegistry sseRegistry;
    private final ObjectMapper objectMapper;

    @Override
    public void onMessage(@NonNull Message message, byte @Nullable [] pattern) {
        try {
            SseEvent event = objectMapper.readValue(message.getBody(), SseEvent.class);
            log.debug("Received broadcast Redis event for user: {}", event.userId());
            sseRegistry.getEmitters(event.userId()).subscribe(emitters -> {
                for (var emitter : emitters) {
                    CustomSseEvent sseEvent = CustomSseEvent.of(event.eventType(), event.eventTopic(), event.payload());
                    emitter.sendEvent(sseEvent).subscribe(success -> {
                        if (!success) {
                            log.warn("Failed to push event via SSE to user {}, session {}",
                                    event.userId(), emitter.getSessionId());
                        }
                    });
                }
            });
        } catch (Exception e) {
            log.error("Failed to process SSE Redis message: {}", e.getMessage());
        }
    }
}
