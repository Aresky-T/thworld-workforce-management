package com.thworld.common_service.dto.zone;

import com.thworld.common_service.entity.Zone;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ZoneResponse {
    private String id;
    private String code;
    private String name;
    private String branchId;
    private String branchName;
    private String parentId;
    private String parentName;
    private Integer capacity;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static ZoneResponse toDTO(Zone zone) {
        return ZoneResponse.builder()
                .id(zone.getId().toString())
                .code(zone.getCode())
                .name(zone.getName())
                .branchId(zone.getBranch() != null ? zone.getBranch().getId().toString() : null)
                .branchName(zone.getBranch() != null ? zone.getBranch().getName() : null)
                .parentId(zone.getParent() != null ? zone.getParent().getId().toString() : null)
                .parentName(zone.getParent() != null ? zone.getParent().getName() : null)
                .capacity(zone.getCapacity())
                .status(zone.getStatus() != null ? zone.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(zone.getCreatedAt()))
                .createdBy(zone.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(zone.getModifiedAt()))
                .modifiedBy(zone.getModifiedBy())
                .build();
    }
}
