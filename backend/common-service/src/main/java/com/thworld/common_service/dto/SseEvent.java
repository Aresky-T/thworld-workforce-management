package com.thworld.common_service.dto;

import com.thworld.common_service.event.RedisPublishableEvent;

public record SseEvent(
        String userId,
        String groupCode,
        String eventType,
        String eventTopic,
        Object payload
) implements RedisPublishableEvent {
    public SseEvent(String userId, String eventType, String eventTopic, Object payload) {
        this(userId, null, eventType, eventTopic, payload);
    }

    @com.fasterxml.jackson.annotation.JsonIgnore
    @Override
    public String getChannel() {
        return "sse:event";
    }
};