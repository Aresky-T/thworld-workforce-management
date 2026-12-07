package com.thworld.auth_service.service.apiconnection;

import com.thworld.auth_service.dto.apiconnection.ApiConnectionCreateForm;
import com.thworld.auth_service.dto.apiconnection.ApiConnectionFilter;
import com.thworld.auth_service.dto.apiconnection.ApiConnectionUpdateForm;
import com.thworld.auth_service.dto.apiconnection.ApiConnectionDetails;
import com.thworld.auth_service.dto.apiconnection.ApiConnectionResponse;
import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.ApiMethod;
import com.thworld.auth_service.event.PermissionUpdateEvent;
import com.thworld.auth_service.event.publisher.RoleApiPermissionEventPublisher;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.ApiConnectionRepository;
import com.thworld.auth_service.repository.RoleApiPermissionRepository;
import com.thworld.auth_service.security.DynamicSecurityService;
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

import java.util.Set;
import java.util.UUID;

import static com.thworld.auth_service.util.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ApiConnectionServiceImp implements ApiConnectionService {

    private final ApiConnectionRepository apiConnectionRepository;
    private final DynamicSecurityService dynamicSecurityService;
    private final RoleApiPermissionEventPublisher roleApiPermissionEventPublisher;
    private final RoleApiPermissionRepository roleApiPermissionRepository;
    private final Messages messages;

    private static final Set<String> ALLOWED_API_CONNECTION_SORT_FIELDS = Set.of(
            "id", "service", "controller", "endpoint", "accessLevel", "method", "activeStatus"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<ApiConnectionResponse> getAll(Pageable pageable, ApiConnectionFilter filter) {
        log.info("Getting api connections with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<ApiConnection> spec = buildSpecification(filter);
        Page<ApiConnection> pageResult = apiConnectionRepository.findAll(
                spec, JpaSpecUtils.sanitizePageable(
                        pageable,
                        ALLOWED_API_CONNECTION_SORT_FIELDS,
                        Sort.by(Sort.Direction.DESC, "endpoint", "method"),
                        MAX_PAGE_SIZE
                )
        );
        return pageResult.map(ApiConnectionResponse::toDTO);
    }

    private Specification<ApiConnection> buildSpecification(ApiConnectionFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getService(), s -> containsIgnoreCase(cb, root.get("service"), s));
            addIfHasText(where, f.getController(), c -> containsIgnoreCase(cb, root.get("controller"), c));
            addIfHasText(where, f.getEndpoint(), e -> containsIgnoreCase(cb, root.get("endpoint"), e));
            addIfNonNull(where, AccessLevel.fromId(f.getAccessLevel()), a -> cb.equal(root.get("accessLevel"), a));
            addIfNonNull(where, ApiMethod.fromId(f.getMethod()), m -> cb.equal(root.get("method"), m));
            addIfNonNull(where, ActiveStatus.fromId(f.getActiveStatus()), st -> cb.equal(root.get("activeStatus"), st));
        });
    }

    @Override
    public ApiConnectionDetails getById(UUID id) {
        log.info("Getting api connection by id: {}", id);
        ApiConnection apiConnection = apiConnectionRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_not_found", id)));
        return ApiConnectionDetails.toDTO(apiConnection);
    }

    @Transactional
    @Override
    public ApiConnectionResponse create(ApiConnectionCreateForm form) {
        log.info("Creating api connection with endpoint: {}", form.getEndpoint());
        ApiConnection apiConnection = ApiConnectionCreateForm.toEntity(form);
        ApiConnection saved = apiConnectionRepository.save(apiConnection);
        refreshRolePermissions();
        return ApiConnectionResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public ApiConnectionResponse update(UUID id, ApiConnectionUpdateForm form) {
        log.info("Updating api connection with id: {}", id);
        ApiConnection apiConnection = apiConnectionRepository.findById(id)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_not_found", id)));

        if (form.getService() != null) {
            apiConnection.setService(form.getService());
        }
        if (form.getController() != null) {
            apiConnection.setController(form.getController());
        }
        if (form.getEndpoint() != null) {
            apiConnection.setEndpoint(form.getEndpoint());
        }
        if (form.getAccessLevel() != null) {
            var accessLevel = com.thworld.auth_service.enumerate.AccessLevel.fromId(form.getAccessLevel());
            if (accessLevel == null) {
                throw new ValidationException(messages.get("com.thworld.auth_service/error.apiconnection_accesslevel_invalid"));
            }
            apiConnection.setAccessLevel(accessLevel);
        }
        if (form.getMethod() != null) {
            var apiMethod = com.thworld.auth_service.enumerate.ApiMethod.fromId(form.getMethod());
            if (apiMethod == null) {
                throw new ValidationException(messages.get("com.thworld.auth_service/error.apiconnection_method_invalid"));
            }
            apiConnection.setMethod(apiMethod);
        }
        if (form.getDescription() != null) {
            apiConnection.setDescription(form.getDescription());
        }
        ActiveStatus activeStatus = ActiveStatus.fromId(form.getActiveStatus());
        if (activeStatus != null) {
            apiConnection.setActiveStatus(activeStatus);
        }

        ApiConnection saved = apiConnectionRepository.save(apiConnection);
        refreshRolePermissions();
        return ApiConnectionResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting api connection with id: {}", id);
        if (!apiConnectionRepository.existsById(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_not_found", id));
        }
        if (roleApiPermissionRepository.existsByApiConnection_Id(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.apiconnection_used_in_system"));
        }
        apiConnectionRepository.deleteById(id);
    }

    private void refreshRolePermissions() {
        dynamicSecurityService.refreshPermissionCache();
        roleApiPermissionEventPublisher.publish(new PermissionUpdateEvent("ALL", "", ""));
    }
}
