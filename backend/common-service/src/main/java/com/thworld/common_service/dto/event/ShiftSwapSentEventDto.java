package com.thworld.common_service.dto.event;

import lombok.Data;

@Data
public class ShiftSwapSentEventDto {
    private java.util.UUID requestId;
    private java.util.UUID branchId;
    private java.util.UUID requesterId;
    private java.lang.String swapType;
    private java.util.UUID requesterShiftId;
    private java.time.LocalDate requesterWorkDate;
    private java.util.UUID desiredShiftId;
    private java.time.LocalDate desiredWorkDate;
}
