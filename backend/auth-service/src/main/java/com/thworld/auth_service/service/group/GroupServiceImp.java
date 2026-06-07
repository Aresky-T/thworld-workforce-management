package com.thworld.auth_service.service.group;

import com.thworld.auth_service.dto.group.*;
import com.thworld.auth_service.entity.*;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.event.PermissionUpdateEvent;
import com.thworld.auth_service.event.publisher.RoleApiPermissionEventPublisher;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.*;
import com.thworld.auth_service.security.DynamicSecurityService;
import com.thworld.auth_service.util.GeneralResources;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

    @Override
    public Page<GroupResponse> getAll(Pageable pageable, GroupFilter filter) {
        log.info("Getting groups with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Group> spec = buildSpecification(filter);
        Page<Group> pageResult = groupRepository.findAll(spec, pageable);
        return pageResult.map(GroupResponse::toDTO);
    }

    @Transactional
    @Override
    public GroupDetails getById(UUID id) {
        log.info("Getting group by id: {}", id);
        Group group = groupRepository.findById(id)
                .orElseThrow(() -> new AuthException("Group not found with id: " + id));
        return GroupDetails.toDTO(group, getGroupApiPermissions(group));
    }

    @Transactional
    @Override
    public GroupDetails getByCode(String code) {
        log.info("Getting group by code: {}", code);
        Group group = groupRepository.findByCode(code)
                .orElseThrow(() -> new AuthException("Group not found with code: " + code));
        return GroupDetails.toDTO(group, getGroupApiPermissions(group));
    }

    @Transactional
    @Override
    public GroupResponse create(GroupCreateForm form) {
        log.info("Creating group with code: {}", form.getCode());

        // Check if code already exists
        Group existing = groupRepository.findByCode(form.getCode()).orElse(null);
        if (existing != null) {
            throw new AuthException("Group code already exists: " + form.getCode());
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
                .orElseThrow(() -> new AuthException("Group not found with id: " + id));

        if (form.getName() != null) {
            group.setName(form.getName());
        }
        if (form.getDescription() != null) {
            group.setDescription(form.getDescription());
        }
        if (form.getStatus() != null) {
            ActiveStatus status = ActiveStatus.fromId(form.getStatus());
            if (status == null) {
                throw new AuthException("Status not found with id: " + form.getStatus());
            }
            group.setStatus(status);
        }

        group.setFullAccessApi(form.isFullAccessApi());
        group.setFullAccessView(form.isFullAccessView());

        var roleApiPermissions = group.getRoleApiPermissions();
        if (roleApiPermissions == null) {
            roleApiPermissions = new ArrayList<>();
            group.setRoleApiPermissions(roleApiPermissions);
        }

        var mappedApiIds = roleApiPermissions.stream()
                .map(rap -> rap.getId().getApiConnectionId())
                .collect(Collectors.toSet());

        if (form.getPermissionTrees() != null) {
            Set<UUID> idsToAdd = new LinkedHashSet<>();
            Set<UUID> idsToRemove = new LinkedHashSet<>();

            for (var api : form.getPermissionTrees()) {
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

        Group saved = groupRepository.save(group);
        dynamicSecurityService.refreshPermissionCache();
        roleApiPermissionEventPublisher.publish(new PermissionUpdateEvent("ALL", "", ""));
        return GroupResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting group with id: {}", id);
        if (!groupRepository.existsById(id)) {
            throw new AuthException("Group not found with id: " + id);
        }
        groupRepository.deleteById(id);
    }

    @Override
    public GroupResponse addUser(UUID groupId, UUID userId) {
        Group group = getGroupById(groupId);
        User user = getUserById(userId);
        if (userGroupMappingRepository.existsById(buildUserGroupMappingId(userId, groupId))) {
            throw new AuthException("User already mapped to group");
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
        //         .orElseThrow(() -> new AuthException("User mapping not found!"));
        group.getUserGroupMappings().removeIf(ugm -> Objects.equals(ugm.getId().getGroupId(), groupId)
                && Objects.equals(ugm.getId().getUserId(), userId));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse addApiConnection(UUID groupId, UUID apiConnectionId) {
        Group group = getGroupById(groupId);
        ApiConnection apiConnection = getApiConnectionById(apiConnectionId);
        if (roleApiPermissionRepository.existsById(buildRoleApiPermissionId(groupId, apiConnectionId))) {
            throw new AuthException("Api connection already mapped to group!");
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
        //         .orElseThrow(() -> new AuthException("Role api permission not found!"));
        group.getRoleApiPermissions().removeIf(rap -> Objects.equals(rap.getId().getGroupId(), groupId)
                        && Objects.equals(rap.getId().getApiConnectionId(), apiConnectionId));
        return GroupResponse.toDTO(groupRepository.save(group));
    }

    @Override
    public GroupResponse addViewFunction(UUID groupId, UUID viewFunctionId) {
        Group group = getGroupById(groupId);
        ViewFunction viewFunction = getViewFunctionById(viewFunctionId);
        if (roleViewFuncPermissionRepository.existsById(buildRoleViewFuncPermissionId(groupId, viewFunctionId))) {
            throw new AuthException("View Function already mapped to group!");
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
        //         .orElseThrow(() -> new AuthException("View Function permission not found!"));
        group.getRoleViewFuncPermissions().removeIf(vfp -> Objects.equals(vfp.getId().getGroupId(), groupId)
                && Objects.equals(vfp.getId().getViewFuncId(), viewFunctionId));
        return GroupResponse.toDTO(groupRepository.save(group));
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

    private Specification<Group> buildSpecification(GroupFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getCode())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("code")),
                        "%" + filter.getCode().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")),
                        "%" + filter.getName().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("status"),
                        filter.getStatus()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    private Group getGroupById(UUID groupId) throws AuthException {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> new AuthException("Group not found with id: " + groupId));
    }

    private User getUserById(UUID userId) throws AuthException {
        return userRepository.findById(userId)
                .orElseThrow(() -> new AuthException("User not found with id: " + userId));
    }

    private ViewFunction getViewFunctionById(UUID viewFunctionId) throws AuthException {
        return viewFunctionRepository.findById(viewFunctionId)
                .orElseThrow(() -> new AuthException("View function not found with id: " + viewFunctionId));
    }

    private ApiConnection getApiConnectionById(UUID apiConnectionId) throws AuthException {
        return apiConnectionRepository.findById(apiConnectionId)
                .orElseThrow(() -> new AuthException("Api connection not found with id: " + apiConnectionId));
    }

    @SuppressWarnings({"unused"})
    private void validateGroupId(UUID groupId) throws AuthException {
        if (!groupRepository.existsById(groupId)) {
            throw new AuthException("Group not found with id: " + groupId);
        }
    }

    private void validateUserId(UUID userId) throws AuthException {
        if (!userRepository.existsById(userId)) {
            throw new AuthException("User not found with id: " + userId);
        }
    }

    private void validateViewFunctionId(UUID viewFunctionId) throws AuthException {
        if (!viewFunctionRepository.existsById(viewFunctionId)) {
            throw new AuthException("View Function not found with id: " + viewFunctionId);
        }
    }

    private void validateApiConnectionId(UUID apiConnectionId) throws AuthException {
        if (!apiConnectionRepository.existsById(apiConnectionId)) {
            throw new AuthException("Api connection not found with id: " + apiConnectionId);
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
