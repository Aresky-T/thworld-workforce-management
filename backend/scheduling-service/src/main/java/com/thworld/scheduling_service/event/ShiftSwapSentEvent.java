package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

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
    private java.util.UUID requestId;
    private java.util.UUID branchId;
    private java.util.UUID requesterId;
    private java.lang.String swapType;
    private java.util.UUID requesterShiftId;
    private java.time.LocalDate requesterWorkDate;
    private java.util.UUID desiredShiftId;
    private java.time.LocalDate desiredWorkDate;

    @Override
    public String getChannel() {
        return "scheduling:events:ShiftSwapSentEvent";
    }
}
