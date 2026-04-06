package com.thworld.common_service.dto.request.staticcategory;

import com.thworld.common_service.entity.StaticCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class StaticCategoryCreateForm {
    @NotNull(message = "Required type")
    @NotBlank(message = "Type cannot be blank!")
    private String type;

    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    private String parentId;
    private String description;

    public static StaticCategory toEntity(StaticCategoryCreateForm form) {
        StaticCategory.StaticCategoryBuilder builder = StaticCategory.builder()
                .type(form.getType())
                .code(form.getCode())
                .name(form.getName())
                .description(form.getDescription());

        if (form.getParentId() != null) {
            builder.parent(StaticCategory.builder().id(java.util.UUID.fromString(form.getParentId())).build());
        }

        return builder.build();
    }
}
