package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapRejectedEventDto;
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
public class ShiftSwapRejectedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "ShiftSwapRejectedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapRejectedEventDto event = objectMapper.readValue(body, ShiftSwapRejectedEventDto.class);

        List<UUID> recipientUserIds = new ArrayList<>();
        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        if (requester != null && requester.getAccountId() != null) {
            recipientUserIds.add(requester.getAccountId());
        }
        Staff target = staffRepository.findById(event.getTargetId()).orElse(null);
        if (target != null && target.getAccountId() != null) {
            recipientUserIds.add(target.getAccountId());
        }

        if (recipientUserIds.isEmpty()) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Map<String, String> variables = Map.of(
                "managerName", managerName,
                "shiftName", event.getShiftName() != null ? event.getShiftName() : "",
                "workDate", event.getWorkDate() != null ? event.getWorkDate().toString() : "",
                "rejectionReason", event.getRejectionReason() != null ? event.getRejectionReason() : "Không có lý do cụ thể",
                "shiftSwapRequestId", event.getShiftSwapRequestId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("SHIFT_SWAP_REJECTED")
                .recipientUserIds(recipientUserIds)
                .senderId(managerAccountId)
                .senderType("MANAGER")
                .entityType("SHIFT_SWAP_REQUEST")
                .entityId(event.getShiftSwapRequestId())
                .templateVariables(variables)
                .priority(1)
                .build();

        notificationService.createNotifications(message);
    }
}
