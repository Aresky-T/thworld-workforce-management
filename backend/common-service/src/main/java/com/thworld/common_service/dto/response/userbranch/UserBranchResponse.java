package com.thworld.common_service.dto.response.userbranch;

import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserBranchResponse {
    private String id;
    private String code;
    private String name;
    private String level;
    private String status;
    private String locationId;
    private String locationName;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static UserBranchResponse toDTO(UserBranch userBranch) {
        return UserBranchResponse.builder()
                .id(userBranch.getId().toString())
                .code(userBranch.getCode())
                .name(userBranch.getName())
                .level(userBranch.getLevel().getId())
                .status(userBranch.getStatus().getId())
                .locationId(userBranch.getLocation() != null ? userBranch.getLocation().getId().toString() : null)
                .locationName(userBranch.getLocation() != null ? userBranch.getLocation().getName() : null)
                .createdAt(DateUtils.formatDateTime(userBranch.getCreatedAt()))
                .createdBy(userBranch.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(userBranch.getModifiedAt()))
                .modifiedBy(userBranch.getModifiedBy())
                .build();
    }
}
