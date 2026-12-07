package com.thworld.scheduling_service.sse;

import com.thworld.scheduling_service.sse.emitter.ReactiveSseEmitter;
import com.thworld.scheduling_service.sse.event.CustomSseEvent;
import com.thworld.scheduling_service.sse.registry.ReactiveSseEmitterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class SseResources {
    private final ReactiveSseEmitterRegistry sseRegistry;

    public void pushScheduleEvent(Set<String> ids, String topic, Object payload) {
        for (String id : ids) {
            pushScheduleEvent(id, topic, payload);
        }
    }

    public void pushScheduleEvent(String id, String topic, Object payload) {
        try {
            List<ReactiveSseEmitter> emitters = sseRegistry.getEmitters(id).block();
            if (emitters != null) {
                CustomSseEvent sseEvent = CustomSseEvent.of("SCHEDULE", topic, payload);
                for (var emitter : emitters) {
                    emitter.sendEvent(sseEvent).subscribe(success -> {
                        if (!success) {
                            log.warn("Failed to push schedule event via SSE to id [{}], session [{}]", id, emitter.getSessionId());
                        }
                    });
                }
            }
        } catch (Exception e) {
            log.error("Failed to send SSE schedule event to user [{}]: {}", id, e.getMessage());
        }
    }

    public void pushScheduleEvent(String id, String topic) {
        pushScheduleEvent(id, topic, null);
    }
}
