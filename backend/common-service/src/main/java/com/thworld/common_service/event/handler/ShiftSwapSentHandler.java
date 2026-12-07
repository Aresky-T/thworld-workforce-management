package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapSentEventDto;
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
public class ShiftSwapSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "ShiftSwapSentEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        ShiftSwapSentEventDto event = objectMapper.readValue(body, ShiftSwapSentEventDto.class);
        log.debug("Received ShiftSwapSentEvent event: {}", event);

        UUID senderId = event.getRequesterId();
        UUID entityId = event.getRequestId();

        Staff sender = staffRepository.findById(senderId).orElse(null);
        if (!isValidStaff(sender)) {
            log.info("No requester (staff) to create shift swap request sent notification");
            return;
        }

        UUID branchId = Optional.ofNullable(event.getBranchId()).orElse(sender.getBranch().getId());
        List<Staff> receivers = staffRepository
                .findAllByBranchIdAndStatusIsAndAccountIdIsNotNull(branchId, ActiveStatus.ACTIVE)
                .stream()
                .filter(s -> s.getAccountId() != null && !s.getId().equals(senderId))
                .toList();

        if (receivers.isEmpty()) {
            log.warn("No recipient user (other staffs) to create shift swap request sent notification");
            return;
        }

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("SHIFT_SWAP_SENT")
                        .sender(sender)
                        .receivers(receivers)
                        .senderType(SenderType.STAFF.getId())
                        .entityType(EntityType.SHIFT_SWAP_REQUEST.getId())
                        .entityId(entityId)
                        .templateVariables(Map.of(
                                "requesterName", sender.getFullName(),
                                "swapTypeName", "SWAP".equalsIgnoreCase(event.getSwapType()) ? "đổi" : "nhường",
                                "shiftName", Optional.ofNullable(shift).map(Shift::getName).orElse("ca không xác định"),
                                "workDate", Optional.ofNullable(DateUtils.formatDDMMYYYY(event.getRequesterWorkDate())).orElse("không xác định"),
                                "requestId", entityId != null ? entityId.toString() : ""
                        ))
                        .priority(0)
                        .build()
        );
    }

    private boolean isValidStaff(Staff staff) {
        return staff != null
                && ActiveStatus.ACTIVE.equals(staff.getStatus())
                && staff.getAccountId() != null;
    }
}
