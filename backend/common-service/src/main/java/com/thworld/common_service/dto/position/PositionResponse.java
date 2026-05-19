package com.thworld.common_service.dto.position;

import com.thworld.common_service.entity.Position;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PositionResponse {
    private String id;
    private String code;
    private String name;
    private String description;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static PositionResponse toDTO(Position position) {
        return PositionResponse.builder()
                .id(position.getId().toString())
                .code(position.getCode())
                .name(position.getName())
                .description(position.getDescription())
                .createdAt(DateUtils.formatDateTime(position.getCreatedAt()))
                .createdBy(position.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(position.getModifiedAt()))
                .modifiedBy(position.getModifiedBy())
                .build();
    }
}
