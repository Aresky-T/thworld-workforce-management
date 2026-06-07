package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Event khi yêu cầu nghỉ phép được tạo thành công<br/>
 * 1. Người nhận: Quản lý cùng chi nhánh<br/>
 * 2. Người gửi: Nhân viên tạo yêu cầu<br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.LeaveRequest}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveRequestSentEvent implements RedisPublishableEvent {
    private java.util.UUID leaveRequestId;
    private java.util.UUID staffId;
    private java.util.UUID branchId;
    private String leaveType;
    private String leaveKind;
    private String leaveTypeNameVi;
    private String leaveKindNameVi;
    private LocalDate startDate;
    private LocalDate endDate;
    private UUID shiftId;
    private LocalDate shiftDate;
    private String reason;

    @Override
    public String getChannel() {
        return "scheduling:events:LeaveRequestSentEvent";
    }
}
