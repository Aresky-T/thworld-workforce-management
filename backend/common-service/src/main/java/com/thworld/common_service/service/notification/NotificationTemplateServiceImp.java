package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.NotificationTemplateFilter;
import com.thworld.common_service.dto.notification.NotificationTemplateRequest;
import com.thworld.common_service.dto.notification.NotificationTemplateResponse;
import com.thworld.common_service.entity.GroupNotificationPermission;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.entity.NotificationTemplateKeyword;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.NotificationPermissionType;
import com.thworld.common_service.enumerate.NotificationScope;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.GroupNotificationPermissionRepository;
import com.thworld.common_service.repository.NotificationTemplateKeywordRepository;
import com.thworld.common_service.repository.NotificationTemplateRepository;
import com.thworld.common_service.utils.JpaSpecUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import com.thworld.common_service.utils.Messages;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationTemplateServiceImp implements NotificationTemplateService {

    private final NotificationTemplateRepository templateRepository;
    private final NotificationTemplateKeywordRepository keywordRepository;
    private final Messages messages;
    private final GroupNotificationPermissionRepository permissionRepository;
    private final RestClient.Builder builder;

    private static final Set<String> ALLOWED_TEMPLATE_SORT_FIELDS = Set.of(
            "id", "code", "name", "entityType", "scope",
            "supportsInApp", "supportsEmail",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    @Transactional
    public NotificationTemplateResponse createTemplate(NotificationTemplateRequest request) {
        log.info("Creating notification template: {}", request.getCode());
        if (templateRepository.findByCode(request.getCode()).isPresent()) {
            throw new CommonException(messages.get("com.thworld.common_service/error.notification_template_code_already_exists", request.getCode()));
        }

        validateActionUrlTemplate(request.getActionUrlTemplate());
        validateKeywords(request);

        NotificationTemplate template = NotificationTemplate.builder()
                .code(request.getCode().toUpperCase())
                .name(request.getName())
                .description(request.getDescription())
                .titleTemplate(request.getTitleTemplate())
                .bodyTemplate(request.getBodyTemplate())
                .entityType(EntityType.fromId(request.getEntityType()))
                .actionUrlTemplate(request.getActionUrlTemplate())
                .supportsInApp(request.isSupportsInApp())
                .supportsEmail(request.isSupportsEmail())
                .scope(NotificationScope.fromId(request.getScope()))
                .build();

        template = templateRepository.save(template);

        if (request.getKeywords() != null) {
            for (String kw : request.getKeywords()) {
                NotificationTemplateKeyword keywordEntity = NotificationTemplateKeyword.builder()
                        .template(template)
                        .keyword(kw)
                        .description("Template placeholder: " + kw)
                        .build();
                keywordRepository.save(keywordEntity);
            }
        }

        return mapToResponse(template);
    }

    @Override
    @Transactional
    public NotificationTemplateResponse updateTemplate(UUID id, NotificationTemplateRequest request) {
        log.info("Updating notification template: {}", id);
        NotificationTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.notification_template_not_found")));

        validateActionUrlTemplate(request.getActionUrlTemplate());
        validateKeywords(request);

        template.setName(request.getName());
        template.setDescription(request.getDescription());
        template.setTitleTemplate(request.getTitleTemplate());
        template.setBodyTemplate(request.getBodyTemplate());
        template.setEntityType(EntityType.fromId(request.getEntityType()));
        template.setActionUrlTemplate(request.getActionUrlTemplate());
        template.setSupportsInApp(request.isSupportsInApp());
        template.setSupportsEmail(request.isSupportsEmail());
        template.setScope(NotificationScope.fromId(request.getScope()));
        
        template = templateRepository.save(template);

        // Refresh template keywords
        keywordRepository.deleteByTemplateId(id);
        if (request.getKeywords() != null) {
            for (String kw : request.getKeywords()) {
                NotificationTemplateKeyword keywordEntity = NotificationTemplateKeyword.builder()
                        .template(template)
                        .keyword(kw)
                        .description("Template placeholder: " + kw)
                        .build();
                keywordRepository.save(keywordEntity);
            }
        }

        // Update permissions
        if (request.getPermissions() != null) {
            List<GroupNotificationPermission> toSavePermissions = new ArrayList<>();
            List<GroupNotificationPermission> toRemovePermissions = new ArrayList<>();
            Set<String> seenKeys = new HashSet<>();

            Map<String, Map<NotificationPermissionType, GroupNotificationPermission>> permissionByGroupCodeMap =
                    permissionRepository.findByTemplate(template).stream()
                            .collect(Collectors.groupingBy(
                                    GroupNotificationPermission::getGroupCode,
                                    Collectors.toMap(GroupNotificationPermission::getPermissionType, Function.identity())
                            ));

            for (NotificationTemplateRequest.PermissionRequest permissionDto : request.getPermissions()) {
                // Validate permission dto groupCode
                String groupCode = permissionDto.getGroupCode();
                if (groupCode == null) continue;

                // Validate permission dto permissionType
                NotificationPermissionType permissionTypeDto = StringUtils.hasText(permissionDto.getPermissionType())
                        ? NotificationPermissionType.fromId(permissionDto.getPermissionType())
                        : null;
                if (permissionTypeDto == null) continue;

                // Check duplicate groupCode + permissionType
                String duplicateKey = groupCode + "#" + permissionTypeDto.getId();
                if (!seenKeys.add(duplicateKey)) {
                    throw new CommonException("Duplicate key value violates unique pair groupCode + permissionType");
                }

                // Đã có groupCode + permissionType mới thì tạo mapping
                GroupNotificationPermission existing = permissionByGroupCodeMap.containsKey(groupCode)
                        ? permissionByGroupCodeMap.get(groupCode).remove(permissionTypeDto)
                        : null;

                toSavePermissions.add(existing != null
                        ? existing
                        : GroupNotificationPermission.builder()
                        .template(template)
                        .groupCode(groupCode)
                        .permissionType(permissionTypeDto)
                        .build()
                );
            }

            // Các entity còn lại trong map thì xóa đi
            permissionByGroupCodeMap.values()
                    .forEach(typeMap -> toRemovePermissions.addAll(typeMap.values()));

            permissionRepository.saveAll(toSavePermissions);
            permissionRepository.deleteAll(toRemovePermissions);
        }

        return mapToResponseWithPermissions(template);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationTemplateResponse> getTemplates(NotificationTemplateFilter filter, Pageable pageable) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_TEMPLATE_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        Specification<NotificationTemplate> notificationTemplateSpec = buildSpecification(filter);
        Page<NotificationTemplate> page = templateRepository.findAll(notificationTemplateSpec, safePageable);
        return page.map(this::mapToResponse);
    }

    private Specification<NotificationTemplate> buildSpecification(NotificationTemplateFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfHasText(where, f.getEntityType(), val -> {
                EntityType entityType = EntityType.fromId(val);
                if (entityType == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.notification_template_entity_type_not_found", val));
                }
                return cb.equal(root.get("entityType"), entityType);
            });
            addIfHasText(where, f.getActionUrlTemplate(), val -> containsIgnoreCase(cb, root.get("actionUrlTemplate"), val));
        });
    }

    @Override
    @Transactional(readOnly = true)
    public NotificationTemplateResponse getTemplateById(UUID id) {
        NotificationTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, messages.get("com.thworld.common_service/error.notification_template_not_found")));
        return mapToResponseWithPermissions(template);
    }

    @Override
    @Transactional
    public void deleteTemplate(UUID id) {
        if (!templateRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, messages.get("com.thworld.common_service/error.notification_template_not_found"));
        }
        keywordRepository.deleteByTemplateId(id);
        templateRepository.deleteById(id);
    }

    private void validateActionUrlTemplate(String actionUrlTemplate) {
        if (!StringUtils.hasText(actionUrlTemplate)) {
            return;
        }
        String trimmed = actionUrlTemplate.trim();
        boolean invalidUrlTemplate = !trimmed.startsWith("/")
                || trimmed.startsWith("//")
                || trimmed.contains(":")
                || trimmed.contains("\\")
                || trimmed.chars().anyMatch(Character::isISOControl);
        if (invalidUrlTemplate) {
            throw new CommonException("Invalid actionUrlTemplate: must be a relative internal path starting with '/'");
        }
    }

    private void validateKeywords(NotificationTemplateRequest request) {
        Set<String> placeholders = new HashSet<>();
        placeholders.addAll(extractPlaceholders(request.getTitleTemplate()));
        placeholders.addAll(extractPlaceholders(request.getBodyTemplate()));
        placeholders.addAll(extractPlaceholders(request.getActionUrlTemplate()));

        List<String> registeredKeywords = request.getKeywords();
        if (registeredKeywords == null) {
            registeredKeywords = Collections.emptyList();
        }

        if (!registeredKeywords.containsAll(placeholders)) {
            Set<String> missing = new HashSet<>(placeholders);
            missing.removeAll(registeredKeywords);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, 
                    messages.get("com.thworld.common_service/error.notification_template_keywords_mismatch", missing));
        }
    }

    private Set<String> extractPlaceholders(String templateStr) {
        if (templateStr == null) {
            return Collections.emptySet();
        }
        Set<String> placeholders = new HashSet<>();
        int index = 0;
        while ((index = templateStr.indexOf("{{", index)) != -1) {
            int end = templateStr.indexOf("}}", index);
            if (end != -1) {
                placeholders.add(templateStr.substring(index + 2, end).trim());
                index = end + 2;
            } else {
                break;
            }
        }
        return placeholders;
    }

    private NotificationTemplateResponse mapToResponse(NotificationTemplate template) {
        List<String> keywords = keywordRepository.findByTemplateId(template.getId())
                .stream()
                .map(NotificationTemplateKeyword::getKeyword)
                .collect(Collectors.toList());

        return NotificationTemplateResponse.fromEntity(template, keywords, null);
    }

    private NotificationTemplateResponse mapToResponseWithPermissions(NotificationTemplate template) {
        List<String> keywords = keywordRepository.findByTemplateId(template.getId())
                .stream()
                .map(NotificationTemplateKeyword::getKeyword)
                .collect(Collectors.toList());

        List<GroupNotificationPermission> permissions = permissionRepository.findByTemplate(template);

        return NotificationTemplateResponse.fromEntity(template, keywords, permissions);
    }
}
