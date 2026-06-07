package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class ShiftSwapAcceptedEventDto {
    private UUID shiftSwapRequestId;
    private UUID requesterId;
    private UUID targetId;
    private UUID branchId;
    private String swapType;
    private UUID shiftId;
    private LocalDate workDate;
}
