package com.thworld.common_service.dto.location;

import lombok.Data;

@Data
public class LocationFilter {
    private String nameVn;
    private String nameEn;
    private String nameNormalized;
    private String level;
}
