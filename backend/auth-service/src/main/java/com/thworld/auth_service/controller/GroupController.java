package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.group.*;
import com.thworld.auth_service.service.group.GroupService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/groups")
@RequiredArgsConstructor
public class GroupController {

    private final GroupService groupService;

    /**
     * GET /api/v1/groups - Get all groups with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<GroupResponse>>> getAll(Pageable pageable, GroupFilter filter) {
        log.info("GET /api/v1/groups");
        return ResponseEntity.ok(ApiResponse.data(groupService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/groups/{id} - Get group by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<GroupDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/groups/{}", id);
        return ResponseEntity.ok(ApiResponse.data(groupService.getById(id)));
    }

    /**
     * POST /api/v1/groups - Create new group
     */
    @PostMapping
    public ResponseEntity<ApiResponse<GroupResponse>> create(@Valid @RequestBody GroupCreateForm form) {
        log.info("POST /api/v1/groups");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(groupService.create(form)));
    }

    /**
     * PUT /api/v1/groups/{id} - Update group
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<GroupResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody GroupUpdateForm form) {
        log.info("PUT /api/v1/groups/{}", id);
        return ResponseEntity.ok(ApiResponse.data(groupService.update(id, form)));
    }

    /**
     * DELETE /api/v1/groups/{id} - Delete group
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/groups/{}", id);
        groupService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Group deleted successfully"));
    }

    @PostMapping("/users")
    public ResponseEntity<ApiResponse<GroupResponse>> addUserToGroup(@Valid @RequestBody GroupForm.GroupUser form) {
        log.info("PUT /api/v1/groups/users");
        var groupResponse = groupService.addUser(UUID.fromString(form.getGroupId()), UUID.fromString(form.getUserId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }

    @DeleteMapping("/users")
    public ResponseEntity<ApiResponse<GroupResponse>> removeUserFromGroup(@Valid @RequestBody GroupForm.GroupUser form) {
        log.info("DELETE /api/v1/groups/users");
        var groupResponse = groupService.deleteUser(UUID.fromString(form.getGroupId()), UUID.fromString(form.getUserId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }

    @PostMapping("/api-connections")
    public ResponseEntity<ApiResponse<GroupResponse>> addApiConnectionToGroup(@Valid @RequestBody GroupForm.GroupApiConnection form) {
        log.info("PUT /api/v1/groups/api-connections");
        var groupResponse = groupService.addApiConnection(UUID.fromString(form.getGroupId()), UUID.fromString(form.getApiConnectionId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }

    @DeleteMapping("/api-connections")
    public ResponseEntity<ApiResponse<GroupResponse>> removeApiFromGroup(@Valid @RequestBody GroupForm.GroupApiConnection form) {
        log.info("DELETE /api/v1/groups/api-connections");
        var groupResponse = groupService.deleteApiConnection(UUID.fromString(form.getGroupId()), UUID.fromString(form.getApiConnectionId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }

    @PostMapping("/view-functions")
    public ResponseEntity<ApiResponse<GroupResponse>> addViewFunctionToGroup(@Valid @RequestBody GroupForm.GroupViewFunction form) {
        log.info("PUT /api/v1/groups/view-functions");
        var groupResponse = groupService.addViewFunction(UUID.fromString(form.getGroupId()), UUID.fromString(form.getViewFunctionId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }

    @DeleteMapping("/view-functions")
    public ResponseEntity<ApiResponse<GroupResponse>> removeViewFunctionFromGroup(@Valid @RequestBody GroupForm.GroupViewFunction form) {
        log.info("DELETE /api/v1/groups/view-functions");
        var groupResponse = groupService.deleteViewFunction(UUID.fromString(form.getGroupId()), UUID.fromString(form.getViewFunctionId()));
        return ResponseEntity.ok(ApiResponse.data(groupResponse));
    }
}
