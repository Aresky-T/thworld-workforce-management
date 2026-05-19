package com.thworld.common_service.dto.zone;

import com.thworld.common_service.entity.Branch;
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
public class ZoneDetails {
    private String id;
    private String code;
    private String name;
    private Integer capacity;
    private String description;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private BranchInfo branch;
    private ParentZoneInfo parentZone;

    public static ZoneDetails toDTO(Zone zone) {
        return ZoneDetails.builder()
                .id(zone.getId().toString())
                .code(zone.getCode())
                .name(zone.getName())
                .capacity(zone.getCapacity())
                .description(zone.getDescription())
                .status(zone.getStatus() != null ? zone.getStatus().getId() : null)
                .createdAt(DateUtils.formatDateTime(zone.getCreatedAt()))
                .createdBy(zone.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(zone.getModifiedAt()))
                .modifiedBy(zone.getModifiedBy())
                .branch(BranchInfo.fromEntity(zone.getBranch()))
                .parentZone(ParentZoneInfo.fromEntity(zone.getParent()))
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
    public static class ParentZoneInfo {
        private String id;
        private String code;
        private String name;
        private Integer capacity;
        private String description;
        private String status;

        public static ParentZoneInfo fromEntity(Zone zone) {
            if (zone == null) return null;
            return ParentZoneInfo.builder()
                    .id(zone.getId().toString())
                    .code(zone.getCode())
                    .name(zone.getName())
                    .capacity(zone.getCapacity())
                    .description(zone.getDescription())
                    .status(zone.getStatus() != null ? zone.getStatus().getId() : null)
                    .build();
        }
    }
}
