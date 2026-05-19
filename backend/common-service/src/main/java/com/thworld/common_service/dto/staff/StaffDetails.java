package com.thworld.common_service.dto.staff;

import com.thworld.common_service.entity.*;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffDetails {
    private String id;
    private String code;
    private String fullName;
    private String fullNameNormalized;
    private String avatarUrl;
    private String gender;
    private LocalDate dateOfBirth;
    private String email;
    private String phone;
    private String address;
    private String status;
    private String accountId;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private BranchInfo branch;
    private PositionInfo position;
    private List<ContractInfo> contracts;
    private List<SkillInfo> skills;

    public static StaffDetails toDTO(Staff staff) {
        List<ContractInfo> contractInfos = staff.getContracts() == null ? Collections.emptyList()
                : staff.getContracts().stream().map(ContractInfo::fromEntity).toList();

        List<SkillInfo> skillInfos = staff.getPosition() == null ? Collections.emptyList()
                : staff.getPosition().getSkills().stream()
                .filter(s -> Objects.equals(s.getStatus(), ActiveStatus.ACTIVE))
                .map(SkillInfo::fromEntity).toList();

        return StaffDetails.builder()
                .id(staff.getId().toString())
                .code(staff.getCode())
                .fullName(staff.getFullName())
                .fullNameNormalized(staff.getFullNameNormalized())
                .avatarUrl(staff.getAvatarUrl())
                .gender(staff.getGender() != null ? staff.getGender().getId() : null)
                .dateOfBirth(staff.getDateOfBirth())
                .email(staff.getEmail())
                .phone(staff.getPhone())
                .address(staff.getAddress())
                .status(staff.getStatus() != null ? staff.getStatus().getId() : null)
                .accountId(staff.getAccountId() != null ? staff.getAccountId().toString() : null)
                .createdAt(DateUtils.formatDateTime(staff.getCreatedAt()))
                .createdBy(staff.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(staff.getModifiedAt()))
                .modifiedBy(staff.getModifiedBy())
                .branch(BranchInfo.fromEntity(staff.getBranch()))
                .position(PositionInfo.fromEntity(staff.getPosition()))
                .contracts(contractInfos)
                .skills(skillInfos)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BranchInfo {
        private String id;
        private String code;
        private String name;
        private String status;

        public static BranchInfo fromEntity(Branch branch) {
            if (branch == null) return null;
            return BranchInfo.builder()
                    .id(branch.getId().toString())
                    .code(branch.getCode())
                    .name(branch.getName())
                    .status(branch.getStatus().getId())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PositionInfo {
        private String id;
        private String code;
        private String name;

        public static PositionInfo fromEntity(Position position) {
            if (position == null) return null;
            return PositionInfo.builder()
                    .id(position.getId().toString())
                    .code(position.getCode())
                    .name(position.getName())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ContractInfo {
        private String id;
        private String contractNumber;
        private String contractType;
        private String contractStatus;
        private LocalDate effectiveFrom;
        private LocalDate effectiveTo;
        BigDecimal maxHoursPerWeek;
        BigDecimal minHoursPerWeek;

        public static ContractInfo fromEntity(StaffContract contract) {
            if (contract == null) return null;
            return ContractInfo.builder()
                    .id(contract.getId().toString())
                    .contractNumber(contract.getContractNumber())
                    .contractType(contract.getContractType().getId())
                    .contractStatus(contract.getStatus().getId())
                    .effectiveFrom(contract.getEffectiveFrom())
                    .effectiveTo(contract.getEffectiveTo())
                    .maxHoursPerWeek(contract.getMaxHoursPerWeek())
                    .minHoursPerWeek(contract.getMinHoursPerWeek())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SkillInfo {
        private String id;
        private String code;
        private String name;
        private String status;

        public static SkillInfo fromEntity(Skill skill) {
            if (skill == null) return null;
            return SkillInfo.builder()
                    .id(skill.getId().toString())
                    .code(skill.getCode())
                    .name(skill.getName())
                    .status(skill.getStatus().getId())
                    .build();
        }
    }
}
