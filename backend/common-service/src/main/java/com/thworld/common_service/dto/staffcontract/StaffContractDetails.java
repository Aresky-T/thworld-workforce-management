package com.thworld.common_service.dto.staffcontract;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.StaffContract;
import com.thworld.common_service.utils.DateUtils;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffContractDetails {
    private String id;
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
    private StaffInfo staff;

    public static StaffContractDetails toDTO(StaffContract contract) {
        return StaffContractDetails.builder()
                .id(contract.getId().toString())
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
                .staff(StaffInfo.fromEntity(contract.getStaff()))
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor(access = AccessLevel.PRIVATE)
    @AllArgsConstructor(access = AccessLevel.PRIVATE)
    public static class StaffInfo {
        private String id;
        private String code;
        private String fullName;
        private String branchCode;

        public static StaffInfo fromEntity(Staff staff) {
            return StaffInfo.builder()
                    .id(staff.getId().toString())
                    .code(staff.getCode())
                    .fullName(staff.getFullName())
                    .branchCode(staff.getBranch() != null ? staff.getBranch().getCode() : null)
                    .build();
        }
    }
}
