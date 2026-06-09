package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapSentEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.repository.ShiftRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.service.notification.NotificationService;
import com.thworld.common_service.utils.DateUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class ShiftSwapSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "ShiftSwapSentEvent";
    }

    @Transactional
    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapSentEventDto event = objectMapper.readValue(body, ShiftSwapSentEventDto.class);

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        String requesterName = requester != null ? requester.getFullName() : "Nhân viên";
        UUID requesterAccountId = requester != null ? requester.getAccountId() : null;

        List<UUID> recipientUserIds = staffRepository.findByBranchId(event.getBranchId())
                .stream()
                .filter(s -> !s.getId().equals(event.getRequesterId()))
                .filter(s -> !s.getPosition().getCode().equals("SUP"))
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        if (recipientUserIds.isEmpty()) {
            log.warn("No recipient user to send shift swap request notification");
            return;
        }

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);
        notificationService.createNotifications(
                RedisNotificationMessage.builder()
                        .templateCode("SHIFT_SWAP_SENT")
                        .recipientUserIds(recipientUserIds)
                        .senderId(requesterAccountId)
                        .senderType("STAFF")
                        .entityType("SHIFT_SWAP_REQUEST")
                        .entityId(event.getRequesterId())
                        .templateVariables(Map.of(
                                "requesterName", requesterName,
                                "swapTypeName", "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi" : "nhường",
                                "shiftName", Optional.ofNullable(shift).map(Shift::getName).orElse("ca không xác định"),
                                "workDate", Optional.ofNullable(event.getDesiredWorkDate()).map(DateUtils::formatDDMMYYYY).orElse("ngày không xác định"),
                                "requestId", event.getRequesterId() != null ? event.getRequesterId().toString() : ""
                        ))
                        .priority(0)
                        .build()
        );
    }
}
