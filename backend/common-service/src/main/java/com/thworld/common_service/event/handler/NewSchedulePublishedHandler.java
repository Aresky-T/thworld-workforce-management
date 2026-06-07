package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.NewSchedulePublishedEventDto;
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
public class NewSchedulePublishedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "NewSchedulePublishedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        NewSchedulePublishedEventDto event = objectMapper.readValue(body, NewSchedulePublishedEventDto.class);

        List<Staff> branchStaff = staffRepository.findByBranchId(event.getBranchId());
        List<UUID> recipientUserIds = branchStaff.stream()
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        if (recipientUserIds.isEmpty()) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Map<String, String> variables = Map.of(
                "managerName", managerName,
                "weekRange", event.getWeekStart().toString() + " - " + event.getWeekEnd().toString(),
                "weekStart", event.getWeekStart().toString(),
                "weekEnd", event.getWeekEnd().toString(),
                "scheduleName", event.getScheduleName() != null ? event.getScheduleName() : "",
                "scheduleId", event.getScheduleId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("NEW_SCHEDULE_PUBLISHED")
                .recipientUserIds(recipientUserIds)
                .senderId(managerAccountId)
                .senderType("MANAGER")
                .entityType("SCHEDULE")
                .entityId(event.getScheduleId())
                .templateVariables(variables)
                .priority(0)
                .build();

        notificationService.createNotifications(message);
    }
}
