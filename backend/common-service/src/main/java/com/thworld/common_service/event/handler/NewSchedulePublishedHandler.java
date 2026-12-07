package com.thworld.common_service.event.handler;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.common_service.dto.event.NewSchedulePublishedEventDto;
import com.thworld.common_service.dto.notification.RedisNotificationMessage;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.SenderType;
import com.thworld.common_service.repository.NotificationTemplateRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class NewSchedulePublishedHandler implements SchedulingEventHandler {

    private final ObjectMapper objectMapper;
    private final StaffRepository staffRepository;
    private final NotificationService notificationService;
    private final NotificationTemplateRepository notificationTemplateRepository;

    @Override
    public String getEventName() {
        return "NewSchedulePublishedEvent";
    }

    @Override
    @Async
    public void handle(byte[] body) throws Exception {
        NewSchedulePublishedEventDto event = objectMapper.readValue(body, NewSchedulePublishedEventDto.class);
        log.debug("Received NewSchedulePublishedEvent event: {}", event);

        Staff sender = staffRepository.findById(event.getManagerId()).orElse(null);
        if (!isValidStaff(sender)) {
            log.warn("No sender (manager) to create NEW_SCHEDULE_PUBLISHED notification");
            return;
        }

        List<Staff> receivers = staffRepository
                .findAllByBranchIdAndStatusIsAndAccountIdIsNotNull(sender.getBranch().getId(), ActiveStatus.ACTIVE);

        if (receivers.isEmpty()) {
            log.warn("No recipient user (staff) to create NEW_SCHEDULE_PUBLISHED notification");
            return;
        }

        notificationService.createNotificationsVer2(
                RedisNotificationMessage.builder()
                        .templateCode("NEW_SCHEDULE_PUBLISHED")
                        .sender(sender)
                        .receivers(receivers)
                        .senderType(SenderType.MANAGER.getId())
                        .entityType(EntityType.SCHEDULE.getId())
                        .entityId(event.getScheduleId())
                        .templateVariables(Map.of(
                                "managerName", sender.getFullName(),
                                "weekRange", event.getWeekStart().toString() + " - " + event.getWeekEnd().toString(),
                                "weekStart", event.getWeekStart().toString(),
                                "weekEnd", event.getWeekEnd().toString(),
                                "scheduleName", event.getScheduleName() != null ? event.getScheduleName() : "",
                                "scheduleId", event.getScheduleId().toString()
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
