package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapRejectedEventDto;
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

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class ShiftSwapRejectedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "ShiftSwapRejectedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapRejectedEventDto event = objectMapper.readValue(body, ShiftSwapRejectedEventDto.class);

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        String requesterName = requester != null ? requester.getFullName() : "Nhân viên yêu cầu ẩn danh";
        UUID requesterAccountId = requester != null ? requester.getAccountId() : null;

        Staff acceptor = staffRepository.findById(event.getTargetId()).orElse(null);
        String acceptorName = acceptor != null ? acceptor.getFullName() : "Đồng nghiệp giấu tên";
        UUID acceptorAccountId = acceptor != null ? acceptor.getAccountId() : null;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý giấu tên";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);
        String shiftName = shift != null ? shift.getName() : "Ca không xác định";
        String workDateStr = Optional.ofNullable(event.getDesiredWorkDate())
                .map(DateUtils::formatDDMMYYYY).orElse("ngày không xác định");
        String swapTypeName = "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi"
                : "GIVE".equalsIgnoreCase(event.getSwapType()) ? "nhường" : "Không xác định";
        String requesterIdStr = Optional.ofNullable(event.getRequesterId()).map(String::valueOf).orElse("");

        if (requesterAccountId != null) {
            notificationService.createNotifications(
                    createShiftSwapRejectedMessage(
                            List.of(requesterAccountId), managerAccountId,
                            event.getRequesterId(),
                            Map.of(
                                    "managerName", managerName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requesterName", "bạn",
                                    "acceptorName", acceptorName,
                                    "requestId", requesterIdStr,
                                    "rejectionReason", "Không có lý do cụ thể"
                            )
                    )
            );
        } else {
            log.warn("Shift Swap requester account is null, no notification to send!");
        }

        if (acceptorAccountId != null) {
            notificationService.createNotifications(
                    createShiftSwapRejectedMessage(
                            List.of(acceptorAccountId), managerAccountId,
                            event.getRequesterId(),
                            Map.of(
                                    "managerName", managerName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requesterName", requesterName,
                                    "acceptorName", "bạn",
                                    "requestId", requesterIdStr,
                                    "rejectionReason", "Không có lý do cụ thể"
                            )
                    )
            );
        } else {
            log.warn("Shift Swap accepter account is null, no notification to send!");
        }
    }

    private RedisNotificationMessage createShiftSwapRejectedMessage(
            List<UUID> recipients, UUID managerId, UUID requesterId, Map<String, String> variables
    ) {
        return RedisNotificationMessage.builder()
                .templateCode("SHIFT_SWAP_REJECTED")
                .recipientUserIds(recipients)
                .senderId(managerId)
                .senderType("MANAGER")
                .entityType("SHIFT_SWAP_REQUEST")
                .entityId(requesterId)
                .templateVariables(variables)
                .priority(1)
                .build();
    }
}
