package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.LeaveRequestSentEventDto;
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

import java.time.temporal.ChronoUnit;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class LeaveRequestSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "LeaveRequestSentEvent";
    }

    @Transactional
    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        LeaveRequestSentEventDto event = objectMapper.readValue(body, LeaveRequestSentEventDto.class);

        Staff staff = event.getStaffId() == null ? null
                : staffRepository.findById(event.getStaffId()).orElse(null);
        String staffName = staff != null ? staff.getFullName() : "Nhân viên không xác định";
        UUID senderAccountId = staff != null ? staff.getAccountId() : null;

        List<Staff> branchStaff = staffRepository.findByBranchId(event.getBranchId());
        List<UUID> managerUserIds = branchStaff.stream()
                .filter(s -> s.getPosition() != null && s.getPosition().getCode().contains("SUP"))
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .toList();

        if (managerUserIds.isEmpty()) return;

        String leavePeriodDesc = "";

        switch (event.getLeaveKind()) {
            case "DAILY" -> {
                if (event.getStartDate().isEqual(event.getEndDate())) {
                    leavePeriodDesc = "ngày " + DateUtils.formatDDMMYYYY(event.getStartDate());
                } else {
                    long leaveCount = ChronoUnit.DAYS.between(event.getStartDate(), event.getEndDate()) + 1;
                    leavePeriodDesc = leaveCount + " ngày từ " + event.getStartDate() + " đến " + event.getEndDate();
                }
            }
            case "SHIFT" -> {
                Shift shift = event.getShiftId() == null ? null
                        : shiftRepository.findById(event.getShiftId()).orElse(null);
                String shiftName = shift != null ? shift.getName() : "Ca không xác định";
                leavePeriodDesc = shiftName + " ngày " + DateUtils.formatDDMMYYYY(event.getShiftDate());
            }
        }

        Map<String, String> variables = Map.of(
                "employeeName", staffName,
                "leaveTypeName", Optional.ofNullable(event.getLeaveTypeNameVi()).orElse(""),
                "leaveKindName", Optional.ofNullable(event.getLeaveKindNameVi()).orElse(""),
                "leavePeriod", leavePeriodDesc,
                "reason", Optional.ofNullable(event.getReason()).orElse(""),
                "leaveRequestId", event.getLeaveRequestId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("LEAVE_REQUEST_SENT")
                .recipientUserIds(managerUserIds)
                .senderId(senderAccountId)
                .senderType("STAFF")
                .entityType("LEAVE_REQUEST")
                .entityId(event.getLeaveRequestId())
                .templateVariables(variables)
                .priority(0)
                .build();

        notificationService.createNotifications(message);
    }
}
