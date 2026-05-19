package com.thworld.scheduling_service.dto.leaverequest;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaveRequestUpdateForm {
    private UUID staffId;
    private UUID shiftId;
    private String leaveType;
    private String leaveKind;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDate shiftDate;
    private String reason;
    private String status;
}
