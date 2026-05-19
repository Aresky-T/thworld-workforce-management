package com.thworld.common_service.dto.location;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationResponse {
    private String id;
    private String nameVn;
    private String nameEn;
    private String nameNormalized;
    private String level;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static LocationResponse toDTO(Location location) {
        return LocationResponse.builder()
                .id(location.getId().toString())
                .nameVn(location.getNameVn())
                .nameEn(location.getNameEn())
                .nameNormalized(location.getNameNormalized())
                .level(location.getLevel().getId())
                .createdAt(DateUtils.formatDateTime(location.getCreatedAt()))
                .createdBy(location.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(location.getModifiedAt()))
                .modifiedBy(location.getModifiedBy())
                .build();
    }
}
