package com.thworld.common_service.dto.staffcontract;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.StaffContract;
import com.thworld.common_service.enumerate.ContractStatus;
import com.thworld.common_service.enumerate.ContractType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
public class StaffContractCreateForm {
    @NotNull(message = "Required staff")
    private String staffId;

    /*@NotNull(message = "Required contract number")
    @NotBlank(message = "Contract number cannot be blank!")
    private String contractNumber;*/

    @NotNull(message = "Required contract type")
    private String contractType;

    @NotNull(message = "Required effective from")
    private LocalDate effectiveFrom;

    @NotNull(message = "Required effective to")
    private LocalDate effectiveTo;

    private BigDecimal maxHoursPerWeek;

    private BigDecimal minHoursPerWeek;

    public static StaffContract toEntity(StaffContractCreateForm form) {
        return StaffContract.builder()
                .staff(Staff.builder().id(java.util.UUID.fromString(form.getStaffId())).build())
                //.contractNumber(form.getContractNumber())
                .contractType(ContractType.fromId(form.getContractType()))
                .effectiveFrom(form.getEffectiveFrom())
                .effectiveTo(form.getEffectiveTo())
                .maxHoursPerWeek(form.getMaxHoursPerWeek())
                .minHoursPerWeek(form.getMinHoursPerWeek())
                .status(ContractStatus.DRAFT)
                .build();
    }
}
