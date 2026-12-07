package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.LeaveRequestRejectedEventDto;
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
        log.debug("Received LeaveRequestRejectedEvent event: {}", event);

        // Handle sender user (manager)
        Staff sender = staffRepository.findById(event.getManagerId()).orElse(null);
        if (!isValidStaff(sender)) {
            log.info("No sender user (manager) to create LEAVE_REQUEST_REJECTED notification");
            return;
        }

        // Handle recipient user (staff)
        Staff receiver = staffRepository.findById(event.getStaffId()).orElse(null);
        if (!isValidStaff(receiver)) {
            log.info("No recipient user (staff) to create LEAVE_REQUEST_REJECTED notification");
            return;
        }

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

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("LEAVE_REQUEST_REJECTED")
                        .sender(sender)
                        .receivers(Collections.singletonList(receiver))
                        .senderType(SenderType.MANAGER.getId())
                        .entityType(EntityType.LEAVE_REQUEST.getId())
                        .entityId(event.getLeaveRequestId())
                        .templateVariables(Map.of(
                                "managerName", sender.getFullName(),
                                "leaveTypeName", Optional.ofNullable(event.getLeaveTypeNameVi()).orElse(""),
                                "leavePeriod", leavePeriodDesc,
                                "rejectionReason", event.getRejectionReason() != null ? event.getRejectionReason() : "Không có lý do cụ thể",
                                "leaveRequestId", event.getLeaveRequestId().toString()
                        ))
                        .priority(1)
                        .build()
        );
    }

    private boolean isValidStaff(Staff staff) {
        return staff != null
                && ActiveStatus.ACTIVE.equals(staff.getStatus())
                && staff.getAccountId() != null;
    }
}
