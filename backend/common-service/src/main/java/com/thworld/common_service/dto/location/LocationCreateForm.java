package com.thworld.common_service.dto.location;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class LocationCreateForm {
    @NotNull(message = "Required nameVn")
    @NotBlank(message = "nameVN cannot be blank!")
    private String nameVn;

    @NotNull(message = "Required nameEn")
    @NotBlank(message = "nameEn cannot be blank!")
    private String nameEn;

    @NotNull(message = "Required nameNormalized")
    @NotBlank(message = "nameNormalized cannot be blank!")
    private String nameNormalized;

    @NotNull(message = "Required level")
    private String level;

    private String parentId;

    public static Location toEntity(LocationCreateForm form) {
        return Location.builder()
                .nameVn(form.nameVn)
                .nameEn(form.nameEn)
                .nameNormalized(form.nameNormalized)
                .level(LocationLevel.fromId(form.getLevel()))
                .build();
    }
}
