package com.thworld.common_service.dto.event;

import lombok.Data;

@Data
public class DesiredShiftRequestSentEventDto {
    private java.util.UUID requestId;
    private java.util.UUID staffId;
    private java.util.UUID branchId;
    private java.time.LocalDate workDate;
    private java.util.UUID shiftId;
    private String reason;
}
