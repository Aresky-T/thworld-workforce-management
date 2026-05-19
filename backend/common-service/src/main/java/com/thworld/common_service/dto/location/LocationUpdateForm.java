package com.thworld.common_service.dto.location;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class LocationUpdateForm {
    private String nameVn;
    private String nameEn;
    private String nameNormalized;
    private String level;
    private String parentId;
}
