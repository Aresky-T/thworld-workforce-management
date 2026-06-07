package com.thworld.scheduling_service.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Event khi yêu cầu nghỉ phép bị từ chối <br/>
 * 1. Người nhận: Nhân viên đã tạo yêu cầu đó <br/>
 * 2. Người gửi: Quản lý từ chối yêu cầu <br/>
 * 3. Related Entity: {@link com.thworld.scheduling_service.entity.LeaveRequest}
 * */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveRequestRejectedEvent implements RedisPublishableEvent {
    private java.util.UUID leaveRequestId;
    private java.util.UUID staffId;
    private java.util.UUID managerId;
    private String leaveType;
    private String leaveKind;
    private String leaveTypeNameVi;
    private String leaveKindNameVi;
    private LocalDate startDate;
    private LocalDate endDate;
    private UUID shiftId;
    private LocalDate shiftDate;
    private String rejectionReason;

    @Override
    public String getChannel() {
        return "scheduling:events:LeaveRequestRejectedEvent";
    }
}
