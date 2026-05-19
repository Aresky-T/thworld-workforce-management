package com.thworld.common_service.dto.branch;

import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BranchResponse {
    private String id;
    private String code;
    private String name;
    private String level;
    private String locationId;
    private String locationName;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static BranchResponse toDTO(Branch branch) {
        return BranchResponse.builder()
                .id(branch.getId().toString())
                .code(branch.getCode())
                .name(branch.getName())
                .level(branch.getLevel() != null ? branch.getLevel().getId() : null)
                .locationId(branch.getLocation() != null ? branch.getLocation().getId().toString() : null)
                .locationName(branch.getLocation() != null ? branch.getLocation().getNameVn() : null)
                .status(branch.getStatus() != null ? branch.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(branch.getCreatedAt()))
                .createdBy(branch.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(branch.getModifiedAt()))
                .modifiedBy(branch.getModifiedBy())
                .build();
    }
}
