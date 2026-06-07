package com.thworld.scheduling_service.dto.shiftswap;

import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShiftSwapFilter {
    private String swapType;
    private String status;
    private LocalDate dateFrom;
    private LocalDate dateTo;
}
