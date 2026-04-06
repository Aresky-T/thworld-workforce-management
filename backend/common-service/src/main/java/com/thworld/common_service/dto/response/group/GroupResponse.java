package com.thworld.common_service.dto.response.group;

import com.thworld.common_service.entity.Group;
import com.thworld.common_service.utils.DateUtils;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupResponse {
    private String id;
    private String code;
    private String name;
    private String status;
    private String createdAt;
    private String createdBy;
    private String modifiedAt;
    private String modifiedBy;

    public static GroupResponse toDTO(Group group) {
        return GroupResponse.builder()
                .id(group.getId().toString())
                .code(group.getCode())
                .name(group.getName())
                .status(group.getStatus().getId())
                .createdAt(DateUtils.formatDateTime(group.getCreatedAt()))
                .createdBy(group.getCreatedBy())
                .modifiedAt(DateUtils.formatDateTime(group.getModifiedAt()))
                .modifiedBy(group.getModifiedBy())
                .build();
    }
}
