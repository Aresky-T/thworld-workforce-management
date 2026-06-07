package com.thworld.common_service.event.handler;

public interface SchedulingEventHandler {
    String getEventName();
    void handle(byte[] body) throws Exception;
}
