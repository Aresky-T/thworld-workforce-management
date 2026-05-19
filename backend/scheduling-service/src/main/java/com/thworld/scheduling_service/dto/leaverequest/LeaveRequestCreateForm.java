package com.thworld.scheduling_service.dto.leaverequest;

import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.LeaveKind;
import com.thworld.scheduling_service.enumerate.LeaveType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class LeaveRequestCreateForm {
    @NotNull(message = "Leave type is required")
    private String leaveType;

    @NotNull(message = "Leave kind is required")
    private String leaveKind;

    // For DAILY leave type
    private LocalDate startDate;
    private LocalDate endDate;

    // For SHIFT leave type
    private String shiftCode;
    private LocalDate shiftDate;

    private String reason;

    public LeaveRequest toEntity() {
        return LeaveRequest.builder()
                .leaveType(LeaveType.fromId(this.getLeaveType()))
                .leaveKind(LeaveKind.fromId(this.getLeaveKind()))
                .startDate(this.getStartDate())
                .endDate(this.getEndDate())
                .shiftDate(this.getShiftDate())
                .reason(this.getReason())
                .build();
    }
}

