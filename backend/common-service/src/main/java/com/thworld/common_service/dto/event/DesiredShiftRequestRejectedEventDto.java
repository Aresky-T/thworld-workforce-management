package com.thworld.common_service.dto.event;

import lombok.Data;

@Data
public class DesiredShiftRequestRejectedEventDto {
    private java.util.UUID requestId;
    private java.util.UUID staffId;
    private java.util.UUID managerId;
    private java.time.LocalDate workDate;
    private java.util.UUID shiftId;
    private String rejectionReason;
}
