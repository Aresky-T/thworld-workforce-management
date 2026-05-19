package com.thworld.scheduling_service.dto.leaverequest;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaveRequestFilter {
    private UUID branchId;
    private UUID staffId;
    private UUID shiftId;
    private String leaveType;
    private String leaveKind;
    private LocalDate leaveStart;
    private LocalDate leaveEnd;
}
