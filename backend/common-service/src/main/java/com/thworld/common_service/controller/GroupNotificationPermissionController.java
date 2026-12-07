package com.thworld.common_service.controller;

import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.notification.BatchGroupNotificationPermissionRequest;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionDTO;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionRequest;
import com.thworld.common_service.service.notification.GroupNotificationPermissionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/group-notification-permissions")
@RequiredArgsConstructor
public class GroupNotificationPermissionController {

    private final GroupNotificationPermissionService permissionService;

    @GetMapping("/group/{groupCode}")
    public ResponseEntity<ApiResponse<List<GroupNotificationPermissionDTO>>> getPermissionsByGroupCode(
            @PathVariable String groupCode
    ) {
        log.info("Fetching notification permissions for group: {}", groupCode);
        List<GroupNotificationPermissionDTO> permissions = permissionService.getPermissionsByGroupCode(groupCode);
        return ResponseEntity.ok(ApiResponse.data(permissions));
    }

    @GetMapping("/template/{templateCode}")
    public ResponseEntity<ApiResponse<List<GroupNotificationPermissionDTO>>> getPermissionsByTemplateCode(
            @PathVariable String templateCode
    ) {
        log.info("Fetching notification permissions for template: {}", templateCode);
        List<GroupNotificationPermissionDTO> permissions = permissionService.getPermissionsByTemplateCode(templateCode);
        return ResponseEntity.ok(ApiResponse.data(permissions));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<GroupNotificationPermissionDTO>> createPermission(
            @RequestBody GroupNotificationPermissionRequest request
    ) {
        log.info("Creating notification permission: group={}, template={}, type={}",
                request.getGroupCode(), request.getTemplateCode(), request.getPermissionType());
        GroupNotificationPermissionDTO permission = permissionService.createPermission(request);
        return ResponseEntity.ok(ApiResponse.data(permission));
    }

    @PutMapping("/batch")
    public ResponseEntity<ApiResponse<List<GroupNotificationPermissionDTO>>> updateGroupPermissionsBatch(
            @RequestBody BatchGroupNotificationPermissionRequest request
    ) {
        log.info("Batch updating notification permissions for group: {}", request.getGroupCode());
        List<GroupNotificationPermissionDTO> permissions = permissionService.updateGroupPermissionsBatch(request);
        return ResponseEntity.ok(ApiResponse.data(permissions));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePermission(@PathVariable UUID id) {
        log.info("Deleting notification permission ID: {}", id);
        permissionService.deletePermission(id);
        return ResponseEntity.noContent().build();
    }
}
