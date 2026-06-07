package com.thworld.common_service.dto;

import java.io.Serializable;

public record SseEvent(
        String userId,
        String eventType,
        String eventTopic,
        Object payload
) implements Serializable { };