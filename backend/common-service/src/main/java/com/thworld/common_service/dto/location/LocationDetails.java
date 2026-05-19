package com.thworld.common_service.dto.location;

import java.util.Objects;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationDetails {
    private String id;
    private String nameVn;
    private String nameEn;
    private String nameNormalized;
    private String level;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;
    private ParentInfo parent;

    public static LocationDetails toDTO(Location location) {
        boolean isCountry = Objects.equals(location.getLevel(), LocationLevel.COUNTRY);
        return LocationDetails.builder()
                .id(location.getId().toString())
                .nameVn(location.getNameVn())
                .nameEn(location.getNameEn())
                .nameNormalized(location.getNameNormalized())
                .level(location.getLevel().getId())
                .parent((!isCountry && location.getParent() != null) ? ParentInfo.fromEntity(location.getParent()) : null)
                .createdAt(DateUtils.formatDateTime(location.getCreatedAt()))
                .createdBy(location.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(location.getModifiedAt()))
                .modifiedBy(location.getModifiedBy())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParentInfo {
        private String id;
        private String nameVn;
        private String nameEn;
        private String nameNormalized;
        private String level;
        private ParentInfo parent;

        public static ParentInfo fromEntity(Location location) {
            if (location == null) {
                return null;
            }

            return ParentInfo.builder()
                    .id(location.getId().toString())
                    .nameVn(location.getNameVn())
                    .nameEn(location.getNameEn())
                    .nameNormalized(location.getNameNormalized())
                    .level(location.getLevel().getId())
                    .parent(location.getParent() != null ? ParentInfo.fromEntity(location.getParent()) : null)
                    .build();
        }
    }
}
