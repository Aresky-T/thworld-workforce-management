package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapAcceptedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.repository.ShiftRepository;
import com.thworld.common_service.service.notification.NotificationService;
import com.thworld.common_service.utils.DateUtils;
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
        String requesterName = requester != null ? requester.getFullName() : "Nhân viên yêu cầu ẩn danh";
        UUID requesterAccountId = requester != null ? requester.getAccountId() : null;

        Staff acceptor = staffRepository.findById(event.getTargetId()).orElse(null);
        String acceptorName = acceptor != null ? acceptor.getFullName() : "Đồng nghiệp giấu tên";
        UUID acceptorAccountId = acceptor != null ? acceptor.getAccountId() : null;

        List<UUID> managerIds = staffRepository.findByBranchId(event.getBranchId())
                .stream()
                .filter(s -> !s.getId().equals(event.getRequesterId())) // exclude sender
                .filter(s -> s.getPosition().getCode().equals("SUP"))
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);
        String shiftName = shift != null ? shift.getName() : "Ca không xác định";
        String workDateStr = Optional.ofNullable(event.getDesiredWorkDate())
                .map(DateUtils::formatDDMMYYYY).orElse("ngày không xác định");
        String swapTypeName = "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi"
                : "GIVE".equalsIgnoreCase(event.getSwapType()) ? "nhường" : "Không xác định";

        if (requesterAccountId != null) {
            notificationService.createNotifications(
                    RedisNotificationMessage.builder()
                            .templateCode("SHIFT_SWAP_ACCEPTED")
                            .recipientUserIds(List.of(requesterAccountId)) // người tạo yêu cầu nhận thông báo
                            .senderId(acceptorAccountId) // người nhận ca gửi thông báo
                            .senderType("STAFF")
                            .entityType("SHIFT_SWAP_REQUEST")
                            .entityId(event.getRequestId())
                            .templateVariables(Map.of(
                                    "acceptorName", acceptorName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requestId", event.getRequesterId().toString()
                            ))
                            .priority(0)
                            .build()
            );
        } else {
            log.warn("Shift Swap requester is null, no notification to send!");
        }

        if (!managerIds.isEmpty()) {
            notificationService.createNotifications(
                    RedisNotificationMessage.builder()
                            .templateCode("SHIFT_SWAP_PENDING_APPROVE")
                            .recipientUserIds(managerIds) // Quản lý duyệt nhận thông báo
                            .senderId(acceptorAccountId) // người nhận ca gửi thông báo
                            .senderType("STAFF")
                            .entityType("SHIFT_SWAP_REQUEST")
                            .entityId(event.getRequesterId())
                            .templateVariables(Map.of(
                                    "requesterName", requesterName,
                                    "acceptorName", acceptorName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", Optional.ofNullable(shift).map(Shift::getName).orElse("ca không xác định"),
                                    "workDate", Optional.ofNullable(event.getDesiredWorkDate()).map(DateUtils::formatDDMMYYYY).orElse("ngày không xác định"),
                                    "requestId", event.getRequesterId() != null ? event.getRequesterId().toString() : ""
                            ))
                            .priority(0)
                            .build()
            );
        } else {
            log.warn("No manager to send ShiftSwapAcceptedEvent notification.");
        }
    }
}
