package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapSentEventDto;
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
public class ShiftSwapSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "ShiftSwapSentEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapSentEventDto event = objectMapper.readValue(body, ShiftSwapSentEventDto.class);

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        String requesterName = requester != null ? requester.getFullName() : "Nhân viên";
        UUID requesterAccountId = requester != null ? requester.getAccountId() : null;

        List<Staff> branchStaff = staffRepository.findByBranchId(event.getBranchId());
        List<UUID> recipientUserIds = branchStaff.stream()
                .filter(s -> !s.getId().equals(event.getRequesterId())) // exclude sender
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        if (recipientUserIds.isEmpty()) return;

        Map<String, String> variables = Map.of(
                "employeeName", requesterName,
                "swapTypeDescription", "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi" : "nhường",
                "shiftName", event.getShiftName() != null ? event.getShiftName() : "",
                "workDate", event.getWorkDate() != null ? event.getWorkDate().toString() : "",
                "shiftSwapRequestId", event.getShiftSwapRequestId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("SHIFT_SWAP_SENT")
                .recipientUserIds(recipientUserIds)
                .senderId(requesterAccountId)
                .senderType("STAFF")
                .entityType("SHIFT_SWAP_REQUEST")
                .entityId(event.getShiftSwapRequestId())
                .templateVariables(variables)
                .priority(0)
                .build();

        notificationService.createNotifications(message);
    }
}
