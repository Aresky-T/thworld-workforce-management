package com.thworld.scheduling_service.event.publisher;

import com.thworld.scheduling_service.event.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaffRequestEventPublisher {
    private final RedisEventPublisher eventPublisher;

    public void publish(LeaveRequestSentEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(LeaveRequestApprovedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(LeaveRequestRejectedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(DesiredShiftRequestSentEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(DesiredShiftRequestApprovedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(DesiredShiftRequestRejectedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(ShiftSwapSentEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(ShiftSwapAcceptedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(ShiftSwapApprovedEvent event) {
        eventPublisher.publish(event);
    }

    public void publish(ShiftSwapRejectedEvent event) {
        eventPublisher.publish(event);
    }
}
