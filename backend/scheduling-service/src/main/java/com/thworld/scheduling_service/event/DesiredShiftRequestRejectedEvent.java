package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event khi yêu cầu chọn ca làm việc mong muốn bị từ chối <br/>
 * 1. Người nhận: Nhân viên đã tạo yêu cầu đó <br/>
 * 2. Người gửi: Quản lý từ chối yêu cầu <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.DesiredShift}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DesiredShiftRequestRejectedEvent implements RedisPublishableEvent {
    private java.util.UUID desiredShiftId;
    private java.util.UUID staffId;
    private java.util.UUID managerId;
    private java.time.LocalDate preferenceDate;
    private java.util.UUID shiftId;
    private String shiftName;
    private String rejectionReason;

    @Override
    public String getChannel() {
        return "scheduling:events:DesiredShiftRequestRejectedEvent";
    }
}
