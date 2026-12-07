package com.thworld.auth_service.service.viewfunction;

import com.thworld.auth_service.dto.viewfunction.*;
import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.Portal;
import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import com.thworld.auth_service.enumerate.ViewFunctionType;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.*;
import com.thworld.auth_service.util.JpaSpecUtils;
import com.thworld.auth_service.util.Messages;
import jakarta.validation.ValidationException;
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

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.thworld.auth_service.util.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ViewFunctionServiceImp implements ViewFunctionService {

    private final ViewFunctionRepository viewFunctionRepository;
    private final RoleViewFuncPermissionRepository roleViewFuncPermissionRepository;
    private final PortalRepository portalRepository;
    private final Messages messages;
    private final GroupRepository groupRepository;
    private final UserGroupMappingRepository userGroupMappingRepository;

    private static final Set<String> ALLOWED_VIEW_FUNC_SORT_FIELDS = Set.of(
            "id", "code", "nameVi", "nameEn", "titleVi", "titleEn",
            "routePath", "accessLevel", "icon", "sortOrder", "funcType",
            "status", "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    private static final int MAX_MENU_TREE_DEPTH = 5;

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<ViewFunctionResponse> getAll(Pageable pageable, ViewFunctionFilter filter) {
        log.info("Getting view functions with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<ViewFunction> spec = buildSpecification(filter);
        Page<ViewFunction> pageResult = viewFunctionRepository.findAll(
                spec, JpaSpecUtils.sanitizePageable(
                        pageable,
                        ALLOWED_VIEW_FUNC_SORT_FIELDS,
                        Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                        MAX_PAGE_SIZE
                )
        );
        return pageResult.map(ViewFunctionResponse::toDTO);
    }

    @Override
    public List<MenuTreeNodeDTO> getMenuTree(UUID portalId) {
        log.info("Building menu tree for portal id: {}", portalId);
        List<ViewFunction> allFunctions = viewFunctionRepository
                .findByPortal_IdAndStatusOrderBySortOrder(portalId, ViewFunctionStatus.ACTIVE);

        Map<UUID, MenuTreeNodeDTO> dtoMap = new HashMap<>();
        List<MenuTreeNodeDTO> rootNodes = new ArrayList<>();

        for (ViewFunction vf : allFunctions) {
            MenuTreeNodeDTO node = MenuTreeNodeDTO.fromEntity(vf);
            dtoMap.put(vf.getId(), node);
        }

        for (ViewFunction vf : allFunctions) {
            MenuTreeNodeDTO currentNode = dtoMap.get(vf.getId());
            if (vf.getParent() != null && dtoMap.containsKey(vf.getParent().getId())) {
                MenuTreeNodeDTO parentNode = dtoMap.get(vf.getParent().getId());
                parentNode.getChildren().add(currentNode);
            } else {
                rootNodes.add(currentNode);
            }
        }

        return rootNodes;
    }

    @Override
    public List<String> getPermittedCodes(String username) {
        List<Group> groups = groupRepository.findAllByUsername(username);
        if (groups.isEmpty()) return Collections.emptyList();
        boolean hasFullAccess = groups.stream().anyMatch(gr -> Boolean.TRUE.equals(gr.getFullAccessView()));
        if (hasFullAccess) {
            return viewFunctionRepository
                    .findByStatus(ViewFunctionStatus.ACTIVE)
                    .stream()
                    .map(ViewFunction::getCode)
                    .toList();
        }

        List<java.util.UUID> groupIds = groups.stream().map(Group::getId).toList();
        return roleViewFuncPermissionRepository
                .findGroupCodesByGroupIdsAndStatus(groupIds, ViewFunctionStatus.ACTIVE);
    }

    @Override
    public Map<String, List<String>> getPermittedViewFuncCodesByPortalCodeMap(String username, String groupCode) {
        // Get groups list for current user
        List<Group> userGroups = new ArrayList<>();

        if (StringUtils.hasText(groupCode)) {
            Group group = groupRepository.findByCode(groupCode)
                    .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.group_not_found_by_code", groupCode)));

            if (!userGroupMappingRepository.existsByUsernameAndGroupCode(username, groupCode)) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.user_is_not_member_of_group", username, groupCode));
            }

            userGroups.add(group);
        } else {
            List<Group> groups = groupRepository.findAllByUsername(username);
            userGroups.addAll(groups);
        }

        // Get viewFunction for groups data
        List<ViewFunction> viewFunctions = new ArrayList<>();
        boolean hasFullAccessViewGroup = userGroups.stream().anyMatch(gr -> Boolean.TRUE.equals(gr.getFullAccessView()));
        if (hasFullAccessViewGroup) {
            viewFunctions.addAll(viewFunctionRepository.findByStatus(ViewFunctionStatus.ACTIVE));
        } else {
            List<java.util.UUID> groupIds = userGroups.stream().map(Group::getId).toList();
            viewFunctions.addAll(roleViewFuncPermissionRepository
                    .findAllViewFunctionsByGroupIdsAndStatus(groupIds, ViewFunctionStatus.ACTIVE));
        }

        final Function<ViewFunction, String> getPortalCodeByViewFunction = (vf) -> vf.getPortal().getCode();

        return viewFunctions.stream()
                .filter(vf -> vf.getPortal() != null)
                .collect(Collectors.groupingBy(
                        getPortalCodeByViewFunction,
                        Collectors.mapping(ViewFunction::getCode, Collectors.toList())
                ));
    }

    @Override
    public ViewFunctionDetails getById(UUID id) {
        log.info("Getting view function by id: {}", id);
        ViewFunction viewFunction = viewFunctionRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_not_found", id)));
        return ViewFunctionDetails.toDTO(viewFunction);
    }

    @Override
    @Transactional
    public ViewFunctionDetails create(ViewFunctionCreateForm form) {
        log.info("Creating view function with code: {}", form.getCode());
        ViewFunction viewFunction = ViewFunctionCreateForm.toEntity(form);
        if (viewFunctionRepository.existsByCode(viewFunction.getCode())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_code_duplicated", viewFunction.getCode()));
        }

        if (form.getParentId() != null) {
            ViewFunction parent = viewFunctionRepository.findById(form.getParentId())
                    .orElseThrow(() -> AuthException.of("Parent view function not found with id: " + form.getParentId()));
            viewFunction.setParent(parent);
        }

        if (form.getPortalId() != null) {
            Portal portal = portalRepository.findById(form.getPortalId())
                    .orElseThrow(() -> AuthException.of("Portal not found with id: " + form.getPortalId()));
            viewFunction.setPortal(portal);
        }

        validateViewFunctionHierarchy(viewFunction.getId(), viewFunction.getParent());
        ViewFunction saved = viewFunctionRepository.save(viewFunction);
        return ViewFunctionDetails.toDTO(saved);
    }

    @Override
    @Transactional
    public ViewFunctionDetails update(UUID id, ViewFunctionUpdateForm form) {
        log.info("Updating view function with id: {}", id);
        ViewFunction viewFunction = viewFunctionRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_not_found", id)));

        viewFunction.setNameVi(form.getNameVi());
        viewFunction.setNameEn(form.getNameEn());
        viewFunction.setTitleVi(form.getTitleVi());
        viewFunction.setTitleEn(form.getTitleEn());
        viewFunction.setRoutePath(form.getRoutePath());
        viewFunction.setIcon(form.getIcon());
        viewFunction.setSortOrder(form.getSortOrder());
        viewFunction.setDescription(form.getDescription());

        // update status field
        if (form.getStatus() != null) {
            ViewFunctionStatus status = ViewFunctionStatus.fromId(form.getStatus());
            if (status == null) {
                throw new ValidationException(messages.get("com.thworld.auth_service/error.viewfunction_status_invalid"));
            }
            viewFunction.setStatus(status);
        }

        // update accessLevel field
        if (form.getAccessLevel() != null) {
            AccessLevel accessLevel = AccessLevel.fromId(form.getAccessLevel());
            if (accessLevel == null) {
                throw new ValidationException(messages.get("com.thworld.auth_service/error.viewfunction_accesslevel_invalid"));
            }
            viewFunction.setAccessLevel(accessLevel);
        }


        // update funcType field
        if (form.getFuncType() != null) {
            ViewFunctionType funcType = ViewFunctionType.fromId(form.getFuncType());
            if (funcType == null) {
                throw new ValidationException(messages.get("com.thworld.auth_service/error.viewfunction_functype_invalid"));
            }
            viewFunction.setFuncType(funcType);
        }

        // update parent field (foreign key, nullable)
        if (form.getParentId() == null) {
            viewFunction.setParent(null);
        } else {
            ViewFunction parent = viewFunctionRepository.findById(form.getParentId())
                    .orElseThrow(() -> AuthException.of("Parent view function not found with id: " + form.getParentId()));
            viewFunction.setParent(parent);
        }

        // update portal entity (foreign key, nullable)
        if (form.getPortalId() == null) {
            viewFunction.setPortal(null);
        } else {
            Portal portal = portalRepository.findById(form.getPortalId())
                    .orElseThrow(() -> AuthException.of("Portal not found with id: " + form.getPortalId()));
            viewFunction.setPortal(portal);
        }

        validateViewFunctionHierarchy(viewFunction.getId(), viewFunction.getParent());
        ViewFunction saved = viewFunctionRepository.save(viewFunction);
        return ViewFunctionDetails.toDTO(saved);
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        log.info("Deleting view function with id: {}", id);
        if (!viewFunctionRepository.existsById(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_not_found", id));
        }
        if (roleViewFuncPermissionRepository.existsByViewFunction_Id(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.viewfunction_used_in_system"));
        }
        viewFunctionRepository.deleteById(id);
    }

    private void validateViewFunctionHierarchy(UUID currentId, ViewFunction candidateParent) {
        if (candidateParent == null) {
            return;
        }
        Set<UUID> visited = new HashSet<>();
        if (currentId != null) {
            visited.add(currentId);
        }
        ViewFunction cursor = candidateParent;
        int depth = 0;
        while (cursor != null) {
            if (!visited.add(cursor.getId())) {
                throw AuthException.of("Phát hiện vòng lặp phân cấp chức năng hiển thị (Cyclic Menu Tree)!");
            }
            if (++depth > MAX_MENU_TREE_DEPTH) {
                throw AuthException.of("Cây menu vượt quá độ sâu tối đa cho phép (" + MAX_MENU_TREE_DEPTH + " cấp)!");
            }
            cursor = cursor.getParent();
        }
    }

    private Specification<ViewFunction> buildSpecification(ViewFunctionFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getNameVi(), val -> containsIgnoreCase(cb, root.get("nameVi"), val));
            addIfHasText(where, f.getNameEn(), val -> containsIgnoreCase(cb, root.get("nameEn"), val));
            addIfHasText(where, f.getRoutePath(), val -> containsIgnoreCase(cb, root.get("routePath"), val));
            addIfNonNull(where, AccessLevel.fromId(f.getAccessLevel()), val -> cb.equal(root.get("accessLevel"), val));
            addIfNonNull(where, ViewFunctionType.fromId(f.getFuncType()), val -> cb.equal(root.get("funcType"), val));
            addIfNonNull(where, ViewFunctionStatus.fromId(f.getStatus()), val -> cb.equal(root.get("status"), val));
            addIfNonNull(where, f.getPortalId(), val -> cb.equal(root.get("portal").get("id"), val));
            addIfNonNull(where, f.getParentId(), val -> cb.equal(root.get("parent").get("id"), val));
        });
    }
}