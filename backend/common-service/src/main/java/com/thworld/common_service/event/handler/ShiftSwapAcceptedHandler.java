package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapAcceptedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.repository.ShiftRepository;
import com.thworld.common_service.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class ShiftSwapAcceptedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final ShiftRepository shiftRepository;
    private final NotificationService notificationService;

    @Override
    public String getEventName() {
        return "ShiftSwapAcceptedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapAcceptedEventDto event = objectMapper.readValue(body, ShiftSwapAcceptedEventDto.class);

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        if (requester == null || requester.getAccountId() == null) return;

        Staff acceptor = staffRepository.findById(event.getTargetId()).orElse(null);
        String acceptorName = acceptor != null ? acceptor.getFullName() : "Đồng nghiệp";
        UUID acceptorAccountId = acceptor != null ? acceptor.getAccountId() : null;

        String shiftName = "Ca làm việc";
        if (event.getShiftId() != null) {
            shiftName = shiftRepository.findById(event.getShiftId())
                    .map(Shift::getName)
                    .orElse("Ca làm việc");
        }

        Map<String, String> variables = Map.of(
                "acceptorName", acceptorName,
                "swapTypeDescription", "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi" : "nhường",
                "shiftName", shiftName,
                "workDate", event.getWorkDate() != null ? event.getWorkDate().toString() : "",
                "shiftSwapRequestId", event.getShiftSwapRequestId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("SHIFT_SWAP_ACCEPTED")
                .recipientUserIds(List.of(requester.getAccountId()))
                .senderId(acceptorAccountId)
                .senderType("STAFF")
                .entityType("SHIFT_SWAP_REQUEST")
                .entityId(event.getShiftSwapRequestId())
                .templateVariables(variables)
                .priority(1)
                .build();

        notificationService.createNotifications(message);
    }
}
