package com.thworld.common_service.dto.request.location;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class LocationCreateForm {
    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required level")
    private String level;

    private String parentId;

    public static Location toEntity(LocationCreateForm form) {
        Location.LocationBuilder builder = Location.builder()
                .name(form.getName())
                .level(LocationLevel.fromId(form.getLevel()));

        if (form.getParentId() != null) {
            builder.parent(Location.builder().id(java.util.UUID.fromString(form.getParentId())).build());
        }

        return builder.build();
    }
}
