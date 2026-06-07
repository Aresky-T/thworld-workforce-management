package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event khi lịch làm việc của nhân viên được chỉnh sửa thành công <br/>
 * 1. Người nhận: Nhân viên cùng chi nhánh với quản lý sửa lịch của nhân viên đó <br/>
 * 2. Người gửi: Quản lý sửa lịch làm việc của nhân viên cùng chi nhánh <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.ScheduleAssignment}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffScheduleUpdatedEvent implements RedisPublishableEvent {
    private java.util.UUID staffId;
    private java.util.UUID branchId;
    private java.util.UUID managerId;
    private java.util.UUID scheduleId;
    private String scheduleName;
    private java.time.LocalDate weekStart;
    private java.time.LocalDate weekEnd;

    @Override
    public String getChannel() {
        return "scheduling:events:StaffScheduleUpdatedEvent";
    }
}
