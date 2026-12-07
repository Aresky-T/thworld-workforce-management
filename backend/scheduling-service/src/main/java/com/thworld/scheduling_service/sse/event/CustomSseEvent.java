package com.thworld.scheduling_service.sse.event;

import com.thworld.scheduling_service.sse.SseEventType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomSseEvent {
    private String id;
    private String type;
    private String topic;
    private Object data;
    private OffsetDateTime timestamp;

    public static CustomSseEvent heartbeat() {
        return of(SseEventType.HEARTBEAT, null);
    }

    public static CustomSseEvent notification(Object data) {
        return of(SseEventType.NOTIFICATION, data);
    }

    public static CustomSseEvent message(String event, Object data) {
        return of(SseEventType.MESSAGE, event, data);
    }

    public static CustomSseEvent error(String message) {
        return of(SseEventType.ERROR, message);
    }

    public static CustomSseEvent of(String type, String topic, Object data) {
        return CustomSseEvent.builder()
                .id(UUID.randomUUID().toString())
                .type(type)
                .topic(topic)
                .data(data)
                .timestamp(OffsetDateTime.now())
                .build();
    }

    public static CustomSseEvent of(SseEventType type, Object data) {
        return CustomSseEvent.builder()
                .id(UUID.randomUUID().toString())
                .type(type.getId())
                .data(data)
                .timestamp(OffsetDateTime.now())
                .build();
    }

    public static CustomSseEvent of(SseEventType type, String topic, Object data) {
        return CustomSseEvent.builder()
                .id(UUID.randomUUID().toString())
                .type(type.getId())
                .topic(topic)
                .data(data)
                .timestamp(OffsetDateTime.now())
                .build();
    }
}
