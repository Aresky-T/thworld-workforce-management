package com.thworld.common_service.dto.response.staticcategory;

import com.thworld.common_service.entity.StaticCategory;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaticCategoryResponse {
    private String id;
    private String type;
    private String code;
    private String name;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static StaticCategoryResponse toDTO(StaticCategory staticCategory) {
        return StaticCategoryResponse.builder()
                .id(staticCategory.getId().toString())
                .type(staticCategory.getType())
                .code(staticCategory.getCode())
                .name(staticCategory.getName())
                .createdAt(DateUtils.formatDateTime(staticCategory.getCreatedAt()))
                .createdBy(staticCategory.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(staticCategory.getModifiedAt()))
                .modifiedBy(staticCategory.getModifiedBy())
                .build();
    }
}
