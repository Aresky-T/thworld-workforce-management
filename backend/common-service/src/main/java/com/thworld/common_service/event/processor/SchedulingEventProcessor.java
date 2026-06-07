package com.thworld.common_service.event.processor;

import com.thworld.common_service.event.handler.SchedulingEventHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
public class SchedulingEventProcessor {

    private final Map<String, SchedulingEventHandler> handlers;

    public SchedulingEventProcessor(List<SchedulingEventHandler> handlerList) {
        this.handlers = handlerList.stream()
                .collect(Collectors.toMap(SchedulingEventHandler::getEventName, Function.identity()));
    }

    public void process(String eventName, byte[] body) {
        SchedulingEventHandler handler = handlers.get(eventName);
        if (handler != null) {
            try {
                handler.handle(body);
            } catch (Exception e) {
                // Log the raw payload for troubleshooting/retry mechanism
                log.error("Error executing handler for event {}. Raw payload: {}. Error: {}", 
                        eventName, new String(body), e.getMessage(), e);
            }
        } else {
            log.warn("No handler registered for event type: {}", eventName);
        }
    }
}
