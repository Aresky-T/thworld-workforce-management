package com.thworld.common_service.dto.branch;

import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Location;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.entity.Zone;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BranchDetails {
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
    private LocationInfo location;
    private List<ShiftInfo> shifts;
    private List<ZoneInfo> zones;

    public static BranchDetails toDTO(Branch branch) {
        List<ShiftInfo> shiftInfos = branch.getShifts() == null ? Collections.emptyList()
                : branch.getShifts().stream().map(ShiftInfo::fromEntity).toList();

        List<ZoneInfo> zoneInfos = branch.getZones() == null ? Collections.emptyList()
                : branch.getZones().stream().map(ZoneInfo::fromEntity).toList();

        return BranchDetails.builder()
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
                .location(branch.getLocation() != null ? LocationInfo.fromEntity(branch.getLocation()) : null)
                .shifts(shiftInfos)
                .zones(zoneInfos)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LocationInfo {
        private String id;
        private String nameVn;
        private String nameEn;
        private String nameNormalized;
        private String level;

        public static LocationInfo fromEntity(Location location) {
            return LocationInfo.builder()
                    .id(location.getId().toString())
                    .nameVn(location.getNameVn())
                    .nameEn(location.getNameEn())
                    .nameNormalized(location.getNameNormalized())
                    .level(location.getLevel().getId())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ZoneInfo {
        private String id;
        private String code;
        private String name;
        private Integer capacity;
        private String description;
        private String status;
        private ZoneInfo parentZone;

        public static ZoneInfo fromEntity(Zone zone) {
            return ZoneInfo.builder()
                    .id(zone.getId().toString())
                    .code(zone.getCode())
                    .name(zone.getName())
                    .capacity(zone.getCapacity())
                    .description(zone.getDescription())
                    .status(zone.getStatus().getId())
                    .parentZone(Optional.ofNullable(zone.getParent()).map(ZoneInfo::fromEntity).orElse(null))
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShiftInfo {
        private String id;
        private String code;
        private String name;
        private LocalTime startTime;
        private LocalTime endTime;
        private BigDecimal durationHours;
        private String shiftType;
        private Integer breakMinutes;
        private String colorCode;
        private String status;

        public static ShiftInfo fromEntity(Shift shift) {
            return ShiftInfo.builder()
                    .id(shift.getId().toString())
                    .code(shift.getCode())
                    .name(shift.getName())
                    .startTime(shift.getStartTime())
                    .endTime(shift.getEndTime())
                    .durationHours(shift.getDurationHours())
                    .shiftType(shift.getShiftType().getId())
                    .breakMinutes(shift.getBreakMinutes())
                    .colorCode(shift.getColorCode())
                    .status(shift.getStatus().getId())
                    .build();
        }
    }
}
