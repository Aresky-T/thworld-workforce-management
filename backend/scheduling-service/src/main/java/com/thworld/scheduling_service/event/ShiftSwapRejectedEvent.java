package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event khi yêu cầu đổi/nhường ca bị quản lý từ chối <br/>
 * 1. Người nhận: Nhân viên đã nhận yêu cầu cùng với nhân viên tạo yêu cầu đó <br/>
 * 2. Người gửi: Quản lý cùng chi nhánh đã từ chối yêu cầu đó <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.ShiftSwapRequest}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapRejectedEvent implements RedisPublishableEvent {
    private java.util.UUID requestId;
    private java.util.UUID requesterId;
    private java.util.UUID targetId;
    private java.util.UUID managerId;
    private String swapType;

    private java.util.UUID requesterShiftId;
    private java.time.LocalDate requesterWorkDate;
    private java.util.UUID desiredShiftId;
    private java.time.LocalDate desiredWorkDate;

    private String rejectionReason;

    @Override
    public String getChannel() {
        return "scheduling:events:ShiftSwapRejectedEvent";
    }
}
