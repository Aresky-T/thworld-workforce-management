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
public class StaticCategoryDetails {
    private String id;
    private String type;
    private String code;
    private String name;
    private ParentInfo parent;
    private String description;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static StaticCategoryDetails toDTO(StaticCategory staticCategory) {
        return StaticCategoryDetails.builder()
                .id(staticCategory.getId().toString())
                .type(staticCategory.getType())
                .code(staticCategory.getCode())
                .name(staticCategory.getName())
                .parent(staticCategory.getParent() != null ? ParentInfo.fromEntity(staticCategory.getParent()) : null)
                .description(staticCategory.getDescription())
                .createdAt(DateUtils.formatDateTime(staticCategory.getCreatedAt()))
                .createdBy(staticCategory.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(staticCategory.getModifiedAt()))
                .modifiedBy(staticCategory.getModifiedBy())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParentInfo {
        private String id;
        private String type;
        private String code;
        private String name;
        private String description;

        public static ParentInfo fromEntity(StaticCategory staticCategory) {
            if (staticCategory == null) {
                return null;
            }

            return ParentInfo.builder()
                    .id(staticCategory.getId().toString())
                    .type(staticCategory.getType())
                    .code(staticCategory.getCode())
                    .name(staticCategory.getName())
                    .description(staticCategory.getDescription())
                    .build();
        }
    }
}
