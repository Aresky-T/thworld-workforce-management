package com.thworld.auth_service.service.group;

import com.thworld.auth_service.dto.group.*;
import com.thworld.auth_service.entity.*;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import com.thworld.auth_service.event.PermissionUpdateEvent;
import com.thworld.auth_service.event.publisher.RoleApiPermissionEventPublisher;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.*;
import com.thworld.auth_service.security.DynamicSecurityService;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.auth_service.util.JpaSpecUtils;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.thworld.auth_service.util.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class GroupServiceImp implements GroupService {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;
    private final ApiConnectionRepository apiConnectionRepository;
    private final ViewFunctionRepository viewFunctionRepository;
    private final UserGroupMappingRepository userGroupMappingRepository;
    private final RoleApiPermissionRepository roleApiPermissionRepository;
    private final RoleViewFuncPermissionRepository roleViewFuncPermissionRepository;
    private final DynamicSecurityService dynamicSecurityService;
    private final RoleApiPermissionEventPublisher roleApiPermissionEventPublisher;
    private final Messages messages;

    private static final Set<String> ALLOWED_GROUP_SORT_FIELDS = Set.of(
            "id", "code", "name",
            "fullAccessApi", "fullAccessView", "enableStaffQueries", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<GroupResponse> getAll(Pageable pageable, GroupFilter filter) {
        log.info("Getting groups with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Group> spec = buildSpecification(filter);
        Page<Group> pageResult = groupRepository.findAll(
                spec, JpaSpecUtils.sanitizePageable(
                        pageable,
                        ALLOWED_GROUP_SORT_FIELDS,
                        Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                        MAX_PAGE_SIZE
                )
        );
        return pageResult.map(GroupResponse::toDTO);
    }

    @Transactional
    @Override
    public GroupDetails getById(UUID id) {
        log.info("Getting group by id: {}", id);
        Group group = groupRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_id", id)));
        return GroupDetails.toDTO(group, getGroupApiPermissions(group), getGroupViewFuncPermissions(group));
    }

    @Transactional
    @Override
    public GroupDetails getByCode(String code) {
        log.info("Getting group by code: {}", code);
        Group group = groupRepository.findByCode(code)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_code", code)));
        return GroupDetails.toDTO(group, getGroupApiPermissions(group), getGroupViewFuncPermissions(group));
    }

    @Transactional
    @Override
    public GroupResponse create(GroupCreateForm form) {
        log.info("Creating group with code: {}", form.getCode());

        // Check if code already exists
        Group existing = groupRepository.findByCode(form.getCode()).orElse(null);
        if (existing != null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_code_already_exists", form.getCode()));
        }

        Group group = GroupCreateForm.toEntity(form);
        Group savedGroup = groupRepository.save(group);

        List<UUID> userIds = GeneralResources.convertToUuidList(form.getUserIds());
        List<UUID> apiConnectionIds = GeneralResources.convertToUuidList(form.getApiConnectionIds());
        List<UUID> viewFunctionIds = GeneralResources.convertToUuidList(form.getViewFunctionIds());

        if (!userIds.isEmpty()) {
            List<User> users = userRepository.findAllById(userIds);
            List<UserGroupMapping> userGroupMappings = users.stream()
                    .map(user -> buildUserGroupMapping(user, savedGroup))
                    .toList();
            userGroupMappingRepository.saveAll(userGroupMappings);
        }
        if (!apiConnectionIds.isEmpty()) {
            List<ApiConnection> apiConnections = apiConnectionRepository.findAllById(apiConnectionIds);
            List<RoleApiPermission> roleApiPermissions = apiConnections.stream()
                    .map(api -> buildRoleApiPermission(api, savedGroup))
                    .toList();
            roleApiPermissionRepository.saveAll(roleApiPermissions);
        }
        if (!viewFunctionIds.isEmpty()) {
            List<ViewFunction> viewFunctions = viewFunctionRepository.findAllById(viewFunctionIds);
            List<RoleViewFuncPermission> viewFuncPermissions = viewFunctions.stream()
                    .map(func -> buildRoleViewFuncPermission(func, savedGroup))
                    .toList();
            roleViewFuncPermissionRepository.saveAll(viewFuncPermissions);
        }
        return GroupResponse.toDTO(savedGroup);
    }

    @Transactional
    @Override
    public GroupResponse update(UUID id, GroupUpdateForm form) {
        log.info("Updating group with id: {}", id);
        Group group = groupRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_id", id)));

        if (form.getName() != null) {
            group.setName(form.getName());
        }
        if (form.getDescription() != null) {
            group.setDescription(form.getDescription());
        }
        if (form.getStatus() != null) {
            ActiveStatus status = ActiveStatus.fromId(form.getStatus());
            if (status == null) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.group_status_not_found", form.getStatus()));
            }
            group.setStatus(status);
        }

        group.setFullAccessApi(form.isFullAccessApi());
        group.setFullAccessView(form.isFullAccessView());
        group.setEnableStaffQueries(form.isEnableStaffQueries());

        updateGroupUsers(group, form.getUserIds());
        updateGroupApiPermissions(group, form.getPermissionTrees());
        updateGroupViewFunctionPermissions(group, form.getViewFuncPermissionTrees());

        Group saved = groupRepository.save(group);
        dynamicSecurityService.refreshPermissionCache();
        roleApiPermissionEventPublisher.publish(new PermissionUpdateEvent("ALL", "", ""));
        return GroupResponse.toDTO(saved);
    }

    private void updateGroupUsers(Group group, List<String> inputUserIds) {
        if (inputUserIds != null) {
            var userGroupMappings = group.getUserGroupMappings();
            if (userGroupMappings == null) {
                userGroupMappings = new ArrayList<>();
                group.setUserGroupMappings(userGroupMappings);
            }

            var mappedUserIds = userGroupMappings.stream()
                    .map(ugm -> ugm.getId().getUserId())
                    .collect(Collectors.toSet());

            Set<UUID> targetUserIds = new LinkedHashSet<>();
            for (String userIdStr : inputUserIds) {
                if (!StringUtils.hasText(userIdStr)) continue;
                try {
                    targetUserIds.add(UUID.fromString(userIdStr.trim()));
                } catch (IllegalArgumentException e) {
                    log.warn("Invalid UUID format for userId: {}", userIdStr);
                }
            }

            Set<UUID> idsToRemove = mappedUserIds.stream()
                    .filter(uid -> !targetUserIds.contains(uid))
                    .collect(Collectors.toCollection(LinkedHashSet::new));

            Set<UUID> idsToAdd = targetUserIds.stream()
                    .filter(uid -> !mappedUserIds.contains(uid))
                    .collect(Collectors.toCollection(LinkedHashSet::new));

            if (!idsToRemove.isEmpty()) {
                userGroupMappings.removeIf(ugm -> idsToRemove.contains(ugm.getId().getUserId()));
            }

            if (!idsToAdd.isEmpty()) {
                List<User> users = userRepository.findAllById(idsToAdd);
                for (User user : users) {
                    userGroupMappings.add(buildUserGroupMapping(user, group));
                }
            }
        }
    }

    private void updateGroupApiPermissions(Group group, List<GroupApiPermission> inputApiPermissions) {
        if (inputApiPermissions != null) {
            var roleApiPermissions = group.getRoleApiPermissions();
            if (roleApiPermissions == null) {
                roleApiPermissions = new ArrayList<>();
                group.setRoleApiPermissions(roleApiPermissions);
            }

            var mappedApiIds = roleApiPermissions.stream()
                    .map(rap -> rap.getId().getApiConnectionId())
                    .collect(Collectors.toSet());

            if (inputApiPermissions != null) {
                Set<UUID> idsToAdd = new LinkedHashSet<>();
                Set<UUID> idsToRemove = new LinkedHashSet<>();

                for (var api : inputApiPermissions) {
                    String apiIdStr = api.getId() != null ? api.getId() : api.getApiConnectionId();
                    if (apiIdStr == null) continue;
                    try {
                        UUID apiId = UUID.fromString(apiIdStr);
                        if (api.isMapped()) {
                            if (!mappedApiIds.contains(apiId)) {
                                idsToAdd.add(apiId);
                            }
                        } else {
                            if (mappedApiIds.contains(apiId)) {
                                idsToRemove.add(apiId);
                            }
                        }
                    } catch (IllegalArgumentException e) {
                        log.warn("Invalid UUID format for apiConnectionId: {}", apiIdStr);
                    }
                }

                if (!idsToRemove.isEmpty()) {
                    roleApiPermissions.removeIf(rap -> idsToRemove.contains(rap.getId().getApiConnectionId()));
                }

                if (!idsToAdd.isEmpty()) {
                    List<ApiConnection> apiConnections = apiConnectionRepository.findAllById(idsToAdd);
                    for (ApiConnection apiConnection : apiConnections) {
                        roleApiPermissions.add(buildRoleApiPermission(apiConnection, group));
                    }
                }
            }
        }
    }

    private void updateGroupViewFunctionPermissions(Group group, List<GroupViewFuncPermission> inputViewFuncPermissions) {
        // Update View Function permissions (diff-based approach tương tự API permissions)
        if (inputViewFuncPermissions != null) {
            var roleViewFuncPermissions = group.getRoleViewFuncPermissions();
            if (roleViewFuncPermissions == null) {
                roleViewFuncPermissions = new ArrayList<>();
                group.setRoleViewFuncPermissions(roleViewFuncPermissions);
            }

            var mappedViewFuncIds = roleViewFuncPermissions.stream()
                    .map(rvfp -> rvfp.getId().getViewFuncId())
                    .collect(Collectors.toSet());

            Set<UUID> idsToAdd = new LinkedHashSet<>();
            Set<UUID> idsToRemove = new LinkedHashSet<>();

            for (var vfPerm : inputViewFuncPermissions) {
                String vfIdStr = vfPerm.getId();
                if (vfIdStr == null) continue;
                try {
                    UUID vfId = UUID.fromString(vfIdStr);
                    if (vfPerm.isMapped()) {
                        if (!mappedViewFuncIds.contains(vfId)) {
                            idsToAdd.add(vfId);
                        }
                    } else {
                        if (mappedViewFuncIds.contains(vfId)) {
                            idsToRemove.add(vfId);
                        }
                    }
                } catch (IllegalArgumentException e) {
                    log.warn("Invalid UUID for view function: {}", vfIdStr);
                }
            }

            if (!idsToRemove.isEmpty()) {
                roleViewFuncPermissions.removeIf(rvfp -> idsToRemove.contains(rvfp.getId().getViewFuncId()));
            }

            if (!idsToAdd.isEmpty()) {
                List<ViewFunction> viewFunctions = viewFunctionRepository.findAllById(idsToAdd);
                for (ViewFunction viewFunction : viewFunctions) {
                    roleViewFuncPermissions.add(buildRoleViewFuncPermission(viewFunction, group));
                }
            }
        }
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting group with id: {}", id);
        if (!groupRepository.existsById(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_id", id));
        }
        groupRepository.deleteById(id);
    }

    @Override
    public GroupResponse addUser(UUID groupId, UUID userId) {
        Group group = getGroupById(groupId);
        User user = getUserById(userId);
        if (userGroupMappingRepository.existsById(buildUserGroupMappingId(userId, groupId))) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_user_already_mapped"));
        }
        group.getUserGroupMappings().add(buildUserGroupMapping(user, group));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse deleteUser(UUID groupId, UUID userId) {
        Group group = getGroupById(groupId);
        validateUserId(userId);
        // UserGroupMapping userGroupMapping = userGroupMappingRepository
        //         .findById(buildUserGroupMappingId(userId, groupId))
        //         .orElseThrow(() -> AuthException.of("User mapping not found!"));
        group.getUserGroupMappings().removeIf(ugm -> Objects.equals(ugm.getId().getGroupId(), groupId)
                && Objects.equals(ugm.getId().getUserId(), userId));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse addApiConnection(UUID groupId, UUID apiConnectionId) {
        Group group = getGroupById(groupId);
        ApiConnection apiConnection = getApiConnectionById(apiConnectionId);
        if (roleApiPermissionRepository.existsById(buildRoleApiPermissionId(groupId, apiConnectionId))) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_apiconnection_already_mapped"));
        }
        group.getRoleApiPermissions().add(buildRoleApiPermission(apiConnection, group));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse deleteApiConnection(UUID groupId, UUID apiConnectionId) {
        Group group = getGroupById(groupId);
        validateApiConnectionId(apiConnectionId);
        // RoleApiPermission roleApiPermission = roleApiPermissionRepository
        //         .findById(buildRoleApiPermissionId(groupId, apiConnectionId))
        //         .orElseThrow(() -> AuthException.of("Role api permission not found!"));
        group.getRoleApiPermissions().removeIf(rap -> Objects.equals(rap.getId().getGroupId(), groupId)
                        && Objects.equals(rap.getId().getApiConnectionId(), apiConnectionId));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse addViewFunction(UUID groupId, UUID viewFunctionId) {
        Group group = getGroupById(groupId);
        ViewFunction viewFunction = getViewFunctionById(viewFunctionId);
        if (roleViewFuncPermissionRepository.existsById(buildRoleViewFuncPermissionId(groupId, viewFunctionId))) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_viewfunction_already_mapped"));
        }
        group.getRoleViewFuncPermissions().add(buildRoleViewFuncPermission(viewFunction, group));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse deleteViewFunction(UUID groupId, UUID viewFunctionId) {
        Group group = getGroupById(groupId);
        validateViewFunctionId(viewFunctionId);
        // RoleViewFuncPermission viewFuncPermission = roleViewFuncPermissionRepository
        //         .findById(buildRoleViewFuncPermissionId(groupId, viewFunctionId))
        //         .orElseThrow(() -> AuthException.of("View Function permission not found!"));
        group.getRoleViewFuncPermissions().removeIf(vfp -> Objects.equals(vfp.getId().getGroupId(), groupId)
                && Objects.equals(vfp.getId().getViewFuncId(), viewFunctionId));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public boolean existsGroupByUserId(UUID userId) {
        return userGroupMappingRepository.existsByUserId(userId);
    }

    private List<GroupApiPermission> getGroupApiPermissions(Group group) {
        var allActiveApiConnections = apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE);

        var mappingApiConnectionsByIdMap = group.getApiConnections()
                .stream().collect(Collectors.toMap(ApiConnection::getId, Function.identity()));

        List<GroupApiPermission> apiPermissions = new ArrayList<>();
        for (ApiConnection apiConnection : allActiveApiConnections) {
            boolean isMapped = mappingApiConnectionsByIdMap.containsKey(apiConnection.getId());
            GroupApiPermission permission = GroupApiPermission.of(apiConnection, isMapped);
            apiPermissions.add(permission);
        }

        return apiPermissions;
    }

    private List<GroupViewFuncPermission> getGroupViewFuncPermissions(Group group) {
        var allActiveViewFuncs = viewFunctionRepository.findAllByStatus(ViewFunctionStatus.ACTIVE);

        var mappingViewFuncsByIdMap = group.getViewFunctions()
                .stream().collect(Collectors.toMap(ViewFunction::getId, Function.identity()));

        List<GroupViewFuncPermission> viewFuncPermissions = new ArrayList<>();
        for (ViewFunction viewFunction : allActiveViewFuncs) {
            boolean isMapped = mappingViewFuncsByIdMap.containsKey(viewFunction.getId());
            GroupViewFuncPermission permission = GroupViewFuncPermission.of(viewFunction, isMapped);
            viewFuncPermissions.add(permission);
        }

        return viewFuncPermissions;
    }

    private Specification<Group> buildSpecification(GroupFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfNonNull(where, ActiveStatus.fromId(f.getStatus()), val -> cb.equal(root.get("status"), val));
        });
    }

    private Group getGroupById(UUID groupId) throws AuthException {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_id", groupId)));
    }

    private User getUserById(UUID userId) throws AuthException {
        return userRepository.findById(userId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.user_not_found_by_id", userId)));
    }

    private ViewFunction getViewFunctionById(UUID viewFunctionId) throws AuthException {
        return viewFunctionRepository.findById(viewFunctionId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_not_found", viewFunctionId)));
    }

    private ApiConnection getApiConnectionById(UUID apiConnectionId) throws AuthException {
        return apiConnectionRepository.findById(apiConnectionId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_not_found", apiConnectionId)));
    }

    @SuppressWarnings({"unused"})
    private void validateGroupId(UUID groupId) throws AuthException {
        if (!groupRepository.existsById(groupId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_id", groupId));
        }
    }

    private void validateUserId(UUID userId) throws AuthException {
        if (!userRepository.existsById(userId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_not_found_by_id", userId));
        }
    }

    private void validateViewFunctionId(UUID viewFunctionId) throws AuthException {
        if (!viewFunctionRepository.existsById(viewFunctionId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_not_found", viewFunctionId));
        }
    }

    private void validateApiConnectionId(UUID apiConnectionId) throws AuthException {
        if (!apiConnectionRepository.existsById(apiConnectionId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_not_found", apiConnectionId));
        }
    }

    private UserGroupMapping.UserGroupMappingId buildUserGroupMappingId(UUID userId, UUID groupId) {
        return UserGroupMapping.UserGroupMappingId
                .builder().userId(userId).groupId(groupId).build();
    }

    private RoleApiPermission.RoleApiPermissionId buildRoleApiPermissionId(UUID groupId, UUID apiConnectionId) {
        return RoleApiPermission.RoleApiPermissionId
                .builder().groupId(groupId).apiConnectionId(apiConnectionId).build();
    }

    private RoleViewFuncPermission.RoleViewFuncPermissionId buildRoleViewFuncPermissionId(UUID groupId, UUID viewFunctionId) {
        return RoleViewFuncPermission.RoleViewFuncPermissionId
                .builder().groupId(groupId).viewFuncId(viewFunctionId).build();
    }

    private RoleViewFuncPermission buildRoleViewFuncPermission(ViewFunction viewFunction, Group group) {
        return RoleViewFuncPermission.builder()
                .id(buildRoleViewFuncPermissionId(group.getId(), viewFunction.getId()))
                .group(group)
                .viewFunction(viewFunction)
                .build();
    }

    private RoleApiPermission buildRoleApiPermission(ApiConnection api, Group group) {
        return RoleApiPermission.builder()
                .id(buildRoleApiPermissionId(group.getId(), api.getId()))
                .group(group)
                .apiConnection(api)
                .build();
    }

    private UserGroupMapping buildUserGroupMapping(User user, Group group) {
        return UserGroupMapping.builder()
                .id(buildUserGroupMappingId(user.getId(), group.getId()))
                .user(user)
                .group(group)
                .build();
    }
}
