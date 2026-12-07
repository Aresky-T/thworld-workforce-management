package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.StaffScheduleUpdatedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.SenderType;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class StaffScheduleUpdatedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "StaffScheduleUpdatedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        StaffScheduleUpdatedEventDto event = objectMapper.readValue(body, StaffScheduleUpdatedEventDto.class);
        log.debug("Received StaffScheduleUpdatedEvent event: {}", event);

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        if (!isValidStaff(staff)) {
            log.warn("No recipient user (staff) to create STAFF_SCHEDULE_UPDATED notification");
            return;
        }

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        if (!isValidStaff(manager)) {
            log.warn("No sender user (manager) to create STAFF_SCHEDULE_UPDATED notification");
            return;
        }

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("STAFF_SCHEDULE_UPDATED")
                        .sender(manager)
                        .receivers(Collections.singletonList(staff))
                        .senderType(SenderType.MANAGER.getId())
                        .entityType(EntityType.SCHEDULE.getId())
                        .entityId(event.getScheduleId())
                        .templateVariables(Map.of(
                                "managerName", manager.getFullName(),
                                "weekStart", event.getWeekStart() != null ? event.getWeekStart().toString() : "",
                                "weekEnd", event.getWeekEnd() != null ? event.getWeekEnd().toString() : "",
                                "scheduleName", event.getScheduleName() != null ? event.getScheduleName() : "",
                                "scheduleId", event.getScheduleId().toString()
                        ))
                        .priority(0)
                        .build()
        );
    }

    private boolean isValidStaff(Staff staff) {
        return staff != null
                && ActiveStatus.ACTIVE.equals(staff.getStatus())
                && staff.getAccountId() != null;
    }
}
