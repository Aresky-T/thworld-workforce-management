package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event khi yêu cầu đổi/nhường ca được tạo thành công <br/>
 * 1. Người nhận: Các nhân viên cùng chi nhánh với nhân viên tạo yêu cầu đó <br/>
 * 2. Người gửi: Nhân viên tạo yêu cầu <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.ShiftSwapRequest}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapSentEvent implements RedisPublishableEvent {
    private java.util.UUID shiftSwapRequestId;
    private java.util.UUID requesterId;
    private java.util.UUID targetId;
    private java.util.UUID branchId;
    private String swapType;
    private java.time.LocalDate workDate;
    private String shiftName;

    @Override
    public String getChannel() {
        return "scheduling:events:ShiftSwapSentEvent";
    }
}
