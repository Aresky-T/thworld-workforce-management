package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.DesiredShiftRequestSentEventDto;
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
public class DesiredShiftRequestSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "DesiredShiftRequestSentEvent";
    }

    @Transactional
    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        DesiredShiftRequestSentEventDto event = objectMapper.readValue(body, DesiredShiftRequestSentEventDto.class);

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        String staffName = staff != null ? staff.getFullName() : "Nhân viên";
        UUID senderAccountId = staff != null ? staff.getAccountId() : null;

        List<Staff> branchStaff = staffRepository.findByBranchId(event.getBranchId());
        List<UUID> managerUserIds = branchStaff.stream()
                .filter(s -> s.getPosition() != null && "SUP".equalsIgnoreCase(s.getPosition().getCode()))
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        if (managerUserIds.isEmpty()) return;

        Shift shift = event.getShiftId() == null ? null : shiftRepository.findById(event.getShiftId()).orElse(null);

        Map<String, String> variables = Map.of(
                "employeeName", staffName,
                "shiftName", shift != null ? shift.getName() : "",
                "preferenceDate", event.getPreferenceDate() != null ? DateUtils.formatDDMMYYYY(event.getPreferenceDate()) : "Ngày không xác định",
                "desiredShiftId", event.getDesiredShiftId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("DESIRED_SHIFT_REQUEST_SENT")
                .recipientUserIds(managerUserIds)
                .senderId(senderAccountId)
                .senderType("STAFF")
                .entityType("SHIFT")
                .entityId(event.getDesiredShiftId())
                .templateVariables(variables)
                .priority(0)
                .build();

        notificationService.createNotifications(message);
    }
}
