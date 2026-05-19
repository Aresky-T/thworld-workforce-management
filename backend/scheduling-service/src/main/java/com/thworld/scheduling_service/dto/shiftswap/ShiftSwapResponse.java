package com.thworld.scheduling_service.dto.shiftswap;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ShiftSwapResponse {
    private UUID id;
    private UUID requesterId;
    private UUID targetId;
    private UUID requesterAssignmentId;
    private UUID targetAssignmentId;
    private String swapType;
    private String reason;
    private String targetStatus;
    private String managerStatus;
    private String approvedBy;
    private LocalDateTime approvedAt;
    private String createdBy;
    private LocalDateTime createdAt;
    private String modifiedBy;
    private LocalDateTime modifiedAt;
}

