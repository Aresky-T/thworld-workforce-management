package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class LeaveRequestRejectedEventDto {
    private UUID leaveRequestId;
    private UUID staffId;
    private UUID managerId;
    private String leaveType;
    private String leaveKind;
    private String leaveTypeNameVi;
    private String leaveKindNameVi;
    private LocalDate startDate;
    private LocalDate endDate;
    private UUID shiftId;
    private LocalDate shiftDate;
    private String rejectionReason;
}
