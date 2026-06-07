package com.thworld.common_service.event.subscriber;

import com.thworld.common_service.event.processor.SchedulingEventProcessor;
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
public class SchedulingEventSubscriber implements MessageListener {

    private final SchedulingEventProcessor eventProcessor;

    @Override
    public void onMessage(@NonNull Message message, byte @Nullable [] pattern) {
        String channel = new String(message.getChannel());
        byte[] body = message.getBody();
        log.debug("Received scheduling event on channel: {}", channel);

        try {
            // Extract event class name from channel (e.g. "scheduling:events:LeaveRequestSentEvent" -> "LeaveRequestSentEvent")
            String eventName = channel.substring(channel.lastIndexOf(":") + 1);
            eventProcessor.process(eventName, body);
        } catch (Exception e) {
            log.error("Failed to route scheduling event on channel {}: {}", channel, e.getMessage(), e);
        }
    }
}
