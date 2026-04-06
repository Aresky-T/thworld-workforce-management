package com.thworld.common_service.dto.request.staticcategory;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class StaticCategoryUpdateForm {
    private String name;
    private String parentId;
    private String description;
}
