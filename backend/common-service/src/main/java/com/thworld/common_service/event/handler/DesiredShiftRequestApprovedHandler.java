package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.DesiredShiftRequestApprovedEventDto;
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
public class DesiredShiftRequestApprovedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "DesiredShiftRequestApprovedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        DesiredShiftRequestApprovedEventDto event = objectMapper.readValue(body, DesiredShiftRequestApprovedEventDto.class);
        log.debug("Received DesiredShiftRequestApprovedEvent event: {}", event);

        Staff sender = staffRepository.findById(event.getManagerId()).orElse(null);

        if (!isValidStaff(sender)) {
            log.info("No sender user (manager) to create DESIRED_SHIFT_REQUEST_APPROVED notification");
            return;
        }

        Staff receiver = staffRepository.findById(event.getStaffId()).orElse(null);
        if (!isValidStaff(receiver)) {
            log.info("No recipient user (staff) to create DESIRED_SHIFT_REQUEST_APPROVED notification");
            return;
        }

        Shift shift = event.getShiftId() == null ? null : shiftRepository.findById(event.getShiftId()).orElse(null);

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("DESIRED_SHIFT_REQUEST_APPROVED")
                        .sender(sender)
                        .receivers(Collections.singletonList(receiver))
                        .senderType(SenderType.MANAGER.getId())
                        .entityType(EntityType.DESIRED_SHIFT_REQUEST.getId())
                        .entityId(event.getRequestId())
                        .templateVariables(Map.of(
                                "managerName", sender.getFullName(),
                                "shiftName", shift != null ? shift.getName() : "Ca không xác định",
                                "workDate", Optional.ofNullable(DateUtils.formatDDMMYYYY(event.getWorkDate())).orElse("Ngày không xác định"),
                                "desiredShiftId", event.getRequestId().toString()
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
