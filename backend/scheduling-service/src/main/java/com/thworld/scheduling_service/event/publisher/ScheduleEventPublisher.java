package com.thworld.scheduling_service.event.publisher;

import com.thworld.scheduling_service.event.NewSchedulePublishedEvent;
import com.thworld.scheduling_service.event.StaffScheduleUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScheduleEventPublisher {
    private final RedisEventPublisher eventPublisher;

    public void publish(NewSchedulePublishedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(StaffScheduleUpdatedEvent event) {
        eventPublisher.publish(event);
    }
}
