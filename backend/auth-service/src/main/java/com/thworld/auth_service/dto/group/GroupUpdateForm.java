package com.thworld.auth_service.dto.group;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
public class GroupUpdateForm {
    private String name;
    private String description;
    private boolean fullAccessApi;
    private boolean fullAccessView;
    private boolean enableStaffQueries;
    private String status;
    private List<String> userIds;
    private List<GroupApiPermission> permissionTrees;
    private List<GroupViewFuncPermission> viewFuncPermissionTrees;
}
