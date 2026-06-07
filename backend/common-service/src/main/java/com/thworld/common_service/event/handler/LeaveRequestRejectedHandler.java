package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.LeaveRequestRejectedEventDto;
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

import java.time.temporal.ChronoUnit;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class LeaveRequestRejectedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "LeaveRequestRejectedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        LeaveRequestRejectedEventDto event = objectMapper.readValue(body, LeaveRequestRejectedEventDto.class);

        Staff staff = staffRepository.findById(event.getStaffId()).orElse(null);
        if (staff == null || staff.getAccountId() == null) return;

        Staff manager = staffRepository.findById(event.getManagerId()).orElse(null);
        String managerName = manager != null ? manager.getFullName() : "Quản lý";
        UUID managerAccountId = manager != null ? manager.getAccountId() : null;

        String leavePeriodDesc = "";

        switch (event.getLeaveKind()) {
            case "DAILY" -> {
                if (event.getStartDate().isEqual(event.getEndDate())) {
                    leavePeriodDesc = "ngày" + DateUtils.formatDDMMYYYY(event.getStartDate());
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
                "managerName", managerName,
                "leaveTypeName", Optional.ofNullable(event.getLeaveTypeNameVi()).orElse(""),
                "leavePeriod", leavePeriodDesc,
                "rejectionReason", event.getRejectionReason() != null ? event.getRejectionReason() : "Không có lý do cụ thể",
                "leaveRequestId", event.getLeaveRequestId().toString()
        );

        RedisNotificationMessage message = RedisNotificationMessage.builder()
                .templateCode("LEAVE_REQUEST_REJECTED")
                .recipientUserIds(List.of(staff.getAccountId()))
                .senderId(managerAccountId)
                .senderType("MANAGER")
                .entityType("LEAVE_REQUEST")
                .entityId(event.getLeaveRequestId())
                .templateVariables(variables)
                .priority(1)
                .build();

        notificationService.createNotifications(message);
    }
}
