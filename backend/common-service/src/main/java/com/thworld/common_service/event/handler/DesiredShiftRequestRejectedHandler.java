package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.DesiredShiftRequestRejectedEventDto;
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
public class DesiredShiftRequestRejectedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "DesiredShiftRequestRejectedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        DesiredShiftRequestRejectedEventDto event = objectMapper.readValue(body, DesiredShiftRequestRejectedEventDto.class);

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        if (staff == null || staff.getAccountId() == null) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Map<String, String> variables = Map.of(
                "managerName", managerName,
                "shiftName", event.getShiftName() != null ? event.getShiftName() : "",
                "preferenceDate", event.getPreferenceDate() != null ? event.getPreferenceDate().toString() : "",
                "rejectionReason", event.getRejectionReason() != null ? event.getRejectionReason() : "Không có lý do cụ thể",
                "desiredShiftId", event.getDesiredShiftId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("DESIRED_SHIFT_REQUEST_REJECTED")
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
