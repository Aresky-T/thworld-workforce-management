package com.thworld.scheduling_service.dto.shiftswap;

import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapCreateForm {
    @NotNull
    private UUID requesterAssignmentId;

    @NotNull
    private String swapType; // "SWAP" | "GIVE"

    @NotNull
    private LocalDate startDate;
    @NotNull
    private LocalDate endDate;

    // Required for SWAP type - the shift A wants to receive
    private UUID desiredShiftId;
    private LocalDate desiredWorkDate;


    private String reason;
    private LocalDateTime expiresAt;
}
