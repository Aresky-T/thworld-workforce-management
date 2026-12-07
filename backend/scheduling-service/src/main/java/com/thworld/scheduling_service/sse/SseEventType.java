package com.thworld.scheduling_service.sse;


import com.thworld.scheduling_service.enumerate.EnumClass;

public enum SseEventType implements EnumClass<String> {
    CONNECTION("CONNECTION"),
    HEARTBEAT("HEARTBEAT"),
    MESSAGE("MESSAGE"),
    NOTIFICATION("NOTIFICATION"),
    ERROR("ERROR");

    private final String id;

    SseEventType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }
}
