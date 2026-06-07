package com.thworld.common_service.dto.staff;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffResponse {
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
    private String branchId;
    private String branchName;
    private String positionId;
    private String positionName;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static StaffResponse toDTO(Staff staff) {
        return StaffResponse.builder()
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
                .branchId(staff.getBranch() != null ? staff.getBranch().getId().toString() : null)
                .branchName(staff.getBranch() != null ? staff.getBranch().getName() : null)
                .positionId(staff.getPosition() != null ? staff.getPosition().getId().toString() : null)
                .positionName(staff.getPosition() != null ? staff.getPosition().getName() : null)
                .createdAt(DateUtils.formatDateTime(staff.getCreatedAt()))
                .createdBy(staff.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(staff.getModifiedAt()))
                .modifiedBy(staff.getModifiedBy())
                .build();
    }
}
