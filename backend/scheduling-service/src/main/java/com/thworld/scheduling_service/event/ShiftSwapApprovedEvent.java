package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event khi yêu cầu đổi/nhường ca được quản lý duyệt thành công<br/>
 * 1. Người nhận: Nhân viên tạo yêu cầu cùng với nhân viên chấp nhận yêu cầu đó <br/>
 * 2. Người gửi: Quản lý cùng chi nhánh đã duyệt yêu cầu <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.ShiftSwapRequest}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapApprovedEvent implements RedisPublishableEvent {
    private java.util.UUID requestId;
    private java.util.UUID requesterId;
    private java.util.UUID targetId;
    private java.util.UUID managerId;
    private String swapType;

    private java.util.UUID requesterShiftId;
    private java.time.LocalDate requesterWorkDate;
    private java.util.UUID desiredShiftId;
    private java.time.LocalDate desiredWorkDate;

    @Override
    public String getChannel() {
        return "scheduling:events:ShiftSwapApprovedEvent";
    }
}
