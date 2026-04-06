package com.thworld.common_service.dto.request.location;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class LocationUpdateForm {
    private String name;
    private String level;
    private String parentId;
}
