package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.DesiredShiftRequestApprovedEventDto;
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
public class DesiredShiftRequestApprovedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "DesiredShiftRequestApprovedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        DesiredShiftRequestApprovedEventDto event = objectMapper.readValue(body, DesiredShiftRequestApprovedEventDto.class);

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        if (staff == null || staff.getAccountId() == null) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Map<String, String> variables = Map.of(
                "managerName", managerName,
                "shiftName", event.getShiftName() != null ? event.getShiftName() : "",
                "preferenceDate", event.getPreferenceDate() != null ? event.getPreferenceDate().toString() : "",
                "desiredShiftId", event.getDesiredShiftId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("DESIRED_SHIFT_REQUEST_APPROVED")
                .recipientUserIds(List.of(staff.getAccountId()))
                .senderId(managerAccountId)
                .senderType("MANAGER")
                .entityType("SHIFT")
                .entityId(event.getDesiredShiftId())
                .templateVariables(variables)
                .priority(1)
                .build();

        notificationService.createNotifications(message);
    }
}
