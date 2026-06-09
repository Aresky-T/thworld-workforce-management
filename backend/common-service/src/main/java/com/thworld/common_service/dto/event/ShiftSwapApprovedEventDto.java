package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class ShiftSwapApprovedEventDto {
    private java.util.UUID requestId;
    private java.util.UUID requesterId;
    private java.util.UUID targetId;
    private java.util.UUID managerId;
    private String swapType;

    private java.util.UUID requesterShiftId;
    private java.time.LocalDate requesterWorkDate;
    private java.util.UUID desiredShiftId;
    private java.time.LocalDate desiredWorkDate;
}
