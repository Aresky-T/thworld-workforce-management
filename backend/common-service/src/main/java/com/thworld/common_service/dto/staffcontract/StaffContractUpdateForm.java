package com.thworld.common_service.dto.staffcontract;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
public class StaffContractUpdateForm {
    @NotNull(message = "Required contract type")
    private String contractType;

    @NotNull(message = "Required effective from")
    private LocalDate effectiveFrom;

    @NotNull(message = "Required effective to")
    private LocalDate effectiveTo;

    private BigDecimal maxHoursPerWeek;
    private BigDecimal minHoursPerWeek;
    private String status;

}
