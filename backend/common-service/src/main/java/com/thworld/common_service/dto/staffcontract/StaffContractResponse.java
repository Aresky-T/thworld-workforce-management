package com.thworld.common_service.dto.staffcontract;

import com.thworld.common_service.entity.StaffContract;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffContractResponse {
    private String id;
    private String staffId;
    private String staffName;
    private String contractNumber;
    private String contractType;
    private LocalDate effectiveFrom;
    private LocalDate effectiveTo;
    private BigDecimal maxHoursPerWeek;
    private BigDecimal minHoursPerWeek;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static StaffContractResponse toDTO(StaffContract contract) {
        return StaffContractResponse.builder()
                .id(contract.getId().toString())
                .staffId(contract.getStaff() != null ? contract.getStaff().getId().toString() : null)
                .staffName(contract.getStaff() != null ? contract.getStaff().getFullName() : null)
                .contractNumber(contract.getContractNumber())
                .contractType(contract.getContractType() != null ? contract.getContractType().getId() : null)
                .effectiveFrom(contract.getEffectiveFrom())
                .effectiveTo(contract.getEffectiveTo())
                .maxHoursPerWeek(contract.getMaxHoursPerWeek())
                .minHoursPerWeek(contract.getMinHoursPerWeek())
                .status(contract.getStatus() != null ? contract.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(contract.getCreatedAt()))
                .createdBy(contract.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(contract.getModifiedAt()))
                .modifiedBy(contract.getModifiedBy())
                .build();
    }
}
