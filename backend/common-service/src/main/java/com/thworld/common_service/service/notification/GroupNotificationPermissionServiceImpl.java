package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.BatchGroupNotificationPermissionRequest;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionDTO;
import com.thworld.common_service.dto.notification.GroupNotificationPermissionRequest;
import com.thworld.common_service.entity.GroupNotificationPermission;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.GroupNotificationPermissionRepository;
import com.thworld.common_service.repository.NotificationTemplateRepository;
import com.thworld.common_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class GroupNotificationPermissionServiceImpl implements GroupNotificationPermissionService {

    private final GroupNotificationPermissionRepository permissionRepository;
    private final NotificationTemplateRepository templateRepository;
    private final Messages messages;

    @Override
    @Transactional(readOnly = true)
    public List<GroupNotificationPermissionDTO> getPermissionsByGroupCode(String groupCode) {
        return permissionRepository.findByGroupCode(groupCode)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<GroupNotificationPermissionDTO> getPermissionsByTemplateCode(String templateCode) {
        return permissionRepository.findByTemplate_Code(templateCode)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    @Transactional
    public GroupNotificationPermissionDTO createPermission(GroupNotificationPermissionRequest request) {
        NotificationTemplate template = templateRepository.findByCode(request.getTemplateCode())
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.notification_template_not_found_by_code", request.getTemplateCode())));

        boolean exists = permissionRepository.existsByGroupCodeAndTemplate_CodeAndPermissionType(
                request.getGroupCode(), request.getTemplateCode(), request.getPermissionType());
        if (exists) {
            throw new CommonException("Permission already exists");
        }

        GroupNotificationPermission permission = GroupNotificationPermission.builder()
                .groupCode(request.getGroupCode())
                .template(template)
                .permissionType(request.getPermissionType())
                .build();

        permission = permissionRepository.save(permission);
        return mapToDTO(permission);
    }

    @Override
    @Transactional
    public List<GroupNotificationPermissionDTO> updateGroupPermissionsBatch(BatchGroupNotificationPermissionRequest request) {
        permissionRepository.deleteByGroupCode(request.getGroupCode());

        List<GroupNotificationPermission> toSave = new ArrayList<>();
        if (request.getPermissions() != null) {
            for (BatchGroupNotificationPermissionRequest.PermissionItem item : request.getPermissions()) {
                NotificationTemplate template = templateRepository.findByCode(item.getTemplateCode())
                        .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.notification_template_not_found_by_code", item.getTemplateCode())));

                GroupNotificationPermission permission = GroupNotificationPermission.builder()
                        .groupCode(request.getGroupCode())
                        .template(template)
                        .permissionType(item.getPermissionType())
                        .build();
                toSave.add(permission);
            }
        }

        List<GroupNotificationPermission> saved = permissionRepository.saveAll(toSave);
        return saved.stream().map(this::mapToDTO).toList();
    }

    @Override
    @Transactional
    public void deletePermission(UUID id) {
        GroupNotificationPermission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new CommonException("Permission not found"));
        permissionRepository.delete(permission);
    }

    private GroupNotificationPermissionDTO mapToDTO(GroupNotificationPermission permission) {
        return GroupNotificationPermissionDTO.builder()
                .id(permission.getId())
                .groupCode(permission.getGroupCode())
                .templateId(permission.getTemplate() != null ? permission.getTemplate().getId() : null)
                .templateCode(permission.getTemplate() != null ? permission.getTemplate().getCode() : null)
                .templateName(permission.getTemplate() != null ? permission.getTemplate().getName() : null)
                .permissionType(permission.getPermissionType())
                .build();
    }
}
