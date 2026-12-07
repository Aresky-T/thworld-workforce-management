package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.LeaveRequestSentEventDto;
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
public class LeaveRequestSentHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final ShiftRepository shiftRepository;

    @Override
    public String getEventName() {
        return "LeaveRequestSentEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        LeaveRequestSentEventDto event = objectMapper.readValue(body, LeaveRequestSentEventDto.class);
        log.debug("Received LeaveRequestSentEvent event: {}", event);

        Staff sender = staffRepository.findById(event.getStaffId()).orElse(null);
        if (!isValidStaff(sender)) {
            log.warn("No sender (staff) to create LEAVE_REQUEST_SENT notification.");
            return;
        }

        UUID branchId = Optional.ofNullable(event.getBranchId()).orElse(sender.getBranch().getId());
        List<Staff> receivers = staffRepository
                .findAllByBranchIdAndStatusIsAndAccountIdIsNotNull(branchId, ActiveStatus.ACTIVE);

        if (receivers.isEmpty()) {
            log.warn("No recipient user (manager) to create LEAVE_REQUEST_SENT notification");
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
                        .templateCode("LEAVE_REQUEST_SENT")
                        .sender(sender)
                        .receivers(receivers)
                        .senderType(SenderType.STAFF.getId())
                        .entityType(EntityType.LEAVE_REQUEST.getId())
                        .entityId(event.getLeaveRequestId())
                        .templateVariables(Map.of(
                                "staffName", sender.getFullName(),
                                "leaveTypeName", Optional.ofNullable(event.getLeaveTypeNameVi()).orElse(""),
                                "leaveKindName", Optional.ofNullable(event.getLeaveKindNameVi()).orElse(""),
                                "leavePeriod", leavePeriodDesc,
                                "reason", Optional.ofNullable(event.getReason()).orElse(""),
                                "leaveRequestId", event.getLeaveRequestId().toString()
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
