package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Collection;
import java.util.UUID;

/**
 * Event khi lịch làm việc mới được publish thành công <br/>
 * 1. Người nhận: Nhân viên cùng chi nhánh với quản lý tạo lịch <br/>
 * 2. Người gửi: Quản lý tạo lịch làm việc <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.Schedule}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NewSchedulePublishedEvent implements RedisPublishableEvent {
    private java.util.UUID scheduleId;
    private java.util.UUID branchId;
    private java.util.UUID managerId;
    private Collection<UUID> staffIds;
    private java.time.LocalDate weekStart;
    private java.time.LocalDate weekEnd;
    private String scheduleName;

    @Override
    public String getChannel() {
        return "scheduling:events:NewSchedulePublishedEvent";
    }
}
