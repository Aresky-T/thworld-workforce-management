package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.BatchGroupNotificationPermissionRequest;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionDTO;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionRequest;

import java.util.List;
import java.util.UUID;

public interface GroupNotificationPermissionService {
    List<GroupNotificationPermissionDTO> getPermissionsByGroupCode(String groupCode);
    List<GroupNotificationPermissionDTO> getPermissionsByTemplateCode(String templateCode);
    GroupNotificationPermissionDTO createPermission(GroupNotificationPermissionRequest request);
    List<GroupNotificationPermissionDTO> updateGroupPermissionsBatch(BatchGroupNotificationPermissionRequest request);
    void deletePermission(UUID id);
}
