package com.thworld.common_service.dto.event;

import lombok.Data;
import java.util.UUID;
import java.time.LocalDate;

@Data
public class ShiftSwapApprovedEventDto {
    private UUID shiftSwapRequestId;
    private UUID requesterId;
    private UUID targetId;
    private UUID managerId;
    private String swapType;
    private LocalDate workDate;
    private String shiftName;
}
