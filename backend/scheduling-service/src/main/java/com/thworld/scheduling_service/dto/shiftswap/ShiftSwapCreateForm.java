package com.thworld.scheduling_service.dto.shiftswap;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ShiftSwapCreateForm {
    @NotNull(message = "Requester ID is required")
    private UUID requesterId;

    @NotNull(message = "Target ID is required")
    private UUID targetId;

    @NotNull(message = "Requester assignment ID is required")
    private UUID requesterAssignmentId;

    private UUID targetAssignmentId;

    @NotNull(message = "Swap type is required")
    private String swapType;

    private String reason;
}
