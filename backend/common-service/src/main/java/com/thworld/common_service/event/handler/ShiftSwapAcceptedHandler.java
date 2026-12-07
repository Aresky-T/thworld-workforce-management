package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.ShiftSwapAcceptedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.SenderType;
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
        log.debug("Received ShiftSwapAcceptedEvent event: {}", event);

        Staff requester = staffRepository.findById(event.getRequesterId()).orElse(null);
        if (!isValidStaff(requester)) {
            log.warn("No sender user (requester) to send SHIFT_SWAP_REQUEST_ACCEPTED_EVENT notification");
            return;
        }
        String requesterName = requester.getFullName();

        Staff acceptor = staffRepository.findById(event.getTargetId()).orElse(null);
        if (!isValidStaff(acceptor)) {
            log.warn("No receiver user (accepter) to send SHIFT_SWAP_REQUEST_ACCEPTED_EVENT notification");
            return;
        }
        String acceptorName = acceptor.getFullName();

        Shift shift = shiftRepository.findById(event.getRequesterShiftId()).orElse(null);
        String shiftName = shift != null ? shift.getName() : "Ca không xác định";
        String workDateStr = Optional.ofNullable(DateUtils.formatDDMMYYYY(event.getRequesterWorkDate())).orElse("ngày không xác định");
        String swapTypeName = "SWAP".equalsIgnoreCase(event.getSwapType())
                ? "đổi" : ("GIVE".equalsIgnoreCase(event.getSwapType()) ? "nhường" : "Không xác định");

        UUID entityId = event.getRequestId();
        String entityIdStr = Optional.ofNullable(entityId).map(String::valueOf).orElse("");

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("SHIFT_SWAP_ACCEPTED")
                        .sender(acceptor) // người nhận ca gửi thông báo
                        .receivers(Collections.singletonList(requester)) // người tạo yêu cầu nhận thông báo
                        .senderType(SenderType.STAFF.getId())
                        .entityType(EntityType.SHIFT_SWAP_REQUEST.getId())
                        .entityId(entityId)
                        .templateVariables(Map.of(
                                "acceptorName", acceptorName,
                                "swapTypeName", swapTypeName,
                                "shiftName", shiftName,
                                "workDate", workDateStr,
                                "requestId", entityIdStr
                        ))
                        .priority(0)
                        .build()
        );

        List<Staff> branchStaffs = staffRepository
                .findAllByBranchIdAndStatusIsAndAccountIdIsNotNull(event.getBranchId(), ActiveStatus.ACTIVE);
        if (!branchStaffs.isEmpty()) {
            notificationService.createNotificationsVer2(
                    RedisNotificationMessage.builder()
                            .templateCode("SHIFT_SWAP_PENDING_APPROVE")
                            .sender(acceptor)
                            .receivers(branchStaffs)
                            .senderType(SenderType.STAFF.getId())
                            .entityType(EntityType.SHIFT_SWAP_REQUEST.getId())
                            .entityId(entityId)
                            .templateVariables(Map.of(
                                    "requesterName", requesterName,
                                    "acceptorName", acceptorName,
                                    "swapTypeName", swapTypeName,
                                    "shiftName", shiftName,
                                    "workDate", workDateStr,
                                    "requestId", entityIdStr
                            ))
                            .priority(0)
                            .build()
            );
        } else {
            log.warn("No manager to create SHIFT_SWAP_PENDING_APPROVE notification.");
        }
    }

    private boolean isValidStaff(Staff staff) {
        return staff != null
                && ActiveStatus.ACTIVE.equals(staff.getStatus())
                && staff.getAccountId() != null;
    }
}
