package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapApprovedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.SenderType;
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
public class ShiftSwapApprovedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "ShiftSwapApprovedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapApprovedEventDto event = objectMapper.readValue(body, ShiftSwapApprovedEventDto.class);
        log.debug("Received ShiftSwapApprovedEvent event: {}", event);

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);

        if (!isValidStaff(manager)) {
            log.warn("No sender user (manager) to send SHIFT_SWAP_REQUEST_APPROVED_EVENT notification");
            return;
        }

        String managerName = manager.getFullName();

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);
        String shiftName = shift != null ? shift.getName() : "Ca không xác định";
        String workDateStr = Optional.ofNullable(DateUtils.formatDDMMYYYY(event.getRequesterWorkDate())).orElse("ngày không xác định");
        String swapTypeName = "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi"
                : "GIVE".equalsIgnoreCase(event.getSwapType()) ? "nhường" : "Không xác định";

        UUID entityId = event.getRequestId();
        String entityIdStr = Optional.ofNullable(entityId).map(String::valueOf).orElse("");

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        Staff acceptor = staffRepository.findById(event.getTargetId()).orElse(null);

        if (isValidStaff(requester)) {
            notificationService.createNotificationsVer2(
                    createShiftSwapApprovedMessage(
                            manager, Collections.singletonList(requester), entityId,
                            Map.of(
                                    "managerName", managerName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requesterName", "bạn",
                                    "acceptorName", acceptor != null ? acceptor.getFullName() : "Đồng nghiệp giấu tên",
                                    "requestId", entityIdStr
                            )
                    )
            );
        } else {
            log.warn("Shift Swap requester account is null, no SHIFT_SWAP_REQUEST notification to create!");
        }

        if (isValidStaff(acceptor)) {
            notificationService.createNotificationsVer2(
                    createShiftSwapApprovedMessage(
                            manager, Collections.singletonList(acceptor), entityId,
                            Map.of(
                                    "managerName", managerName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requesterName", requester != null ? requester.getFullName() : "Đồng nghiệp giấu tên",
                                    "acceptorName", "bạn",
                                    "requestId", entityIdStr
                            )
                    )
            );
        } else {
            log.warn("Shift Swap accepter account is null, no SHIFT_SWAP_REQUEST notification to create!");
        }
    }

    private RedisNotificationMessage createShiftSwapApprovedMessage(
            Staff sender, List<Staff> receivers, UUID entityId, Map<String, String> variables
    ) {
        return RedisNotificationMessage.builder()
                .templateCode("SHIFT_SWAP_APPROVED")
                .sender(sender)
                .receivers(receivers)
                .senderType(SenderType.MANAGER.getId())
                .entityType(EntityType.SHIFT_SWAP_REQUEST.getId())
                .entityId(entityId)
                .templateVariables(variables)
                .priority(0)
                .build();
    }

    private boolean isValidStaff(Staff staff) {
        return staff != null
                && ActiveStatus.ACTIVE.equals(staff.getStatus())
                && staff.getAccountId() != null;
    }
}
