package com.thworld.scheduling_service.dto.desiredshift;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
public class DesiredShiftFilter {
    private UUID shiftId;
    private LocalDate workDateFrom;
    private LocalDate workDateTo;
    private String approveStatus;
}
