package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.NotificationTemplateRequest;
import com.thworld.common_service.dto.notification.NotificationTemplateResponse;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.entity.NotificationTemplateKeyword;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.repository.NotificationTemplateKeywordRepository;
import com.thworld.common_service.repository.NotificationTemplateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationTemplateServiceImp implements NotificationTemplateService {

    private final NotificationTemplateRepository templateRepository;
    private final NotificationTemplateKeywordRepository keywordRepository;

    @Override
    @Transactional
    public NotificationTemplateResponse createTemplate(NotificationTemplateRequest request) {
        log.info("Creating notification template: {}", request.getCode());
        if (templateRepository.findByCode(request.getCode()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Template code already exists: " + request.getCode());
        }

        validateKeywords(request);

        NotificationTemplate template = NotificationTemplate.builder()
                .code(request.getCode().toUpperCase())
                .name(request.getName())
                .description(request.getDescription())
                .titleTemplate(request.getTitleTemplate())
                .bodyTemplate(request.getBodyTemplate())
                .entityType(EntityType.valueOf(request.getEntityType()))
                .actionUrlTemplate(request.getActionUrlTemplate())
                .supportsInApp(request.isSupportsInApp())
                .supportsEmail(request.isSupportsEmail())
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification template not found"));

        validateKeywords(request);

        template.setName(request.getName());
        template.setDescription(request.getDescription());
        template.setTitleTemplate(request.getTitleTemplate());
        template.setBodyTemplate(request.getBodyTemplate());
        template.setEntityType(EntityType.valueOf(request.getEntityType()));
        template.setActionUrlTemplate(request.getActionUrlTemplate());
        template.setSupportsInApp(request.isSupportsInApp());
        template.setSupportsEmail(request.isSupportsEmail());
        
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

        return mapToResponse(template);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationTemplateResponse> getTemplates(String search, Pageable pageable) {
        Page<NotificationTemplate> page;
        if (search != null && !search.trim().isEmpty()) {
            page = templateRepository.findAllByCodeContainingIgnoreCaseOrNameContainingIgnoreCase(search, search, pageable);
        } else {
            page = templateRepository.findAll(pageable);
        }
        return page.map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public NotificationTemplateResponse getTemplateById(UUID id) {
        NotificationTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification template not found"));
        return mapToResponse(template);
    }

    @Override
    @Transactional
    public void deleteTemplate(UUID id) {
        if (!templateRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification template not found");
        }
        keywordRepository.deleteByTemplateId(id);
        templateRepository.deleteById(id);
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
                    "Placeholders in templates do not match registered keywords. Missing declarations for: " + missing);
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

        return NotificationTemplateResponse.builder()
                .id(template.getId())
                .code(template.getCode())
                .name(template.getName())
                .description(template.getDescription())
                .titleTemplate(template.getTitleTemplate())
                .bodyTemplate(template.getBodyTemplate())
                .entityType(template.getEntityType() != null ? template.getEntityType().name() : null)
                .actionUrlTemplate(template.getActionUrlTemplate())
                .supportsInApp(template.getSupportsInApp())
                .supportsEmail(template.getSupportsEmail())
                .keywords(keywords)
                .createdAt(template.getCreatedAt())
                .modifiedAt(template.getModifiedAt())
                .build();
    }
}
