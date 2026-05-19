package com.thworld.scheduling_service.dto.desiredshift;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DesiredShiftDetails {
    private String id;
    private LocalDate workDate;
    private String reason;
}
