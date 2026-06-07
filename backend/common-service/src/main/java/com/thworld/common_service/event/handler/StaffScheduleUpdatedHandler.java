package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.StaffScheduleUpdatedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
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

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        if (staff == null || staff.getAccountId() == null) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Map<String, String> variables = Map.of(
                "managerName", managerName,
                "weekStart", event.getWeekStart() != null ? event.getWeekStart().toString() : "",
                "weekEnd", event.getWeekEnd() != null ? event.getWeekEnd().toString() : "",
                "scheduleName", event.getScheduleName() != null ? event.getScheduleName() : "",
                "scheduleId", event.getScheduleId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("STAFF_SCHEDULE_UPDATED")
                .recipientUserIds(List.of(staff.getAccountId()))
                .senderId(managerAccountId)
                .senderType("MANAGER")
                .entityType("SCHEDULE")
                .entityId(event.getScheduleId())
                .templateVariables(variables)
                .priority(1)
                .build();

        notificationService.createNotifications(message);
    }
}
