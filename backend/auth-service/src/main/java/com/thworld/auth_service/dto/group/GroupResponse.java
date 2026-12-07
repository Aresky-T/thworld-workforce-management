package com.thworld.auth_service.dto.group;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.util.DateUtils;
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
    private Boolean fullAccessApi;
    private Boolean fullAccessView;
    private Boolean enableStaffQueries;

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
                .fullAccessApi(group.getFullAccessApi())
                .fullAccessView(group.getFullAccessView())
                .enableStaffQueries(group.getEnableStaffQueries())
                .build();
    }
}
