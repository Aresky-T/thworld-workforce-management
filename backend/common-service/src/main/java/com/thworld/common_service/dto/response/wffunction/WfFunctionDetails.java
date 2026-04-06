package com.thworld.common_service.dto.response.wffunction;

import com.thworld.common_service.entity.RoleWfFuncPermission;
import com.thworld.common_service.entity.WfFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WfFunctionDetails {
    private String id;
    private String code;
    private String name;
    private String detailUrl;
    private String status;
    private String description;
    private List<GroupInfo> groups;

    public static WfFunctionDetails toDTO(WfFunction wfFunction) {
        return WfFunctionDetails.builder()
                .id(wfFunction.getId().toString())
                .code(wfFunction.getCode())
                .name(wfFunction.getName())
                .detailUrl(wfFunction.getDetailUrl())
                .status(wfFunction.getStatus().getId())
                .description(wfFunction.getDescription())
                .groups(wfFunction.getRoleWfFuncPermissions() != null
                    ? wfFunction.getRoleWfFuncPermissions().stream().map(GroupInfo::fromEntity).toList()
                    : List.of())
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GroupInfo {
        private String id;
        private String code;
        private String name;
        private String status;

        public static GroupInfo fromEntity(RoleWfFuncPermission roleWfFuncPermission) {
            if (roleWfFuncPermission == null || roleWfFuncPermission.getGroup() == null) {
                return null;
            }

            var group = roleWfFuncPermission.getGroup();
            return GroupInfo.builder()
                    .id(group.getId().toString())
                    .code(group.getCode())
                    .name(group.getName())
                    .status(group.getStatus().getId())
                    .build();
        }
    }
}
