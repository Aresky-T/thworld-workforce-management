package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class ShiftSwapSentEventDto {
    private UUID shiftSwapRequestId;
    private UUID requesterId;
    private UUID targetId;
    private UUID branchId;
    private String swapType;
    private LocalDate workDate;
    private String shiftName;
}
