package com.thworld.common_service.controller;

import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.notification.NotificationTemplateRequest;
import com.thworld.common_service.dto.notification.NotificationTemplateResponse;
import com.thworld.common_service.service.notification.NotificationTemplateService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/notification-templates")
@RequiredArgsConstructor
public class NotificationTemplateController {

    private final NotificationTemplateService templateService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<NotificationTemplateResponse>>> getTemplates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String search) {
        
        log.info("Admin fetching templates: page={}, size={}, search={}", page, size, search);
        Pageable pageable = PageRequest.of(page, size);
        Page<NotificationTemplateResponse> templates = templateService.getTemplates(search, pageable);
        return ResponseEntity.ok(ApiResponse.data(templates));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<NotificationTemplateResponse>> getTemplateById(@PathVariable UUID id) {
        log.info("Admin fetching template detail: {}", id);
        NotificationTemplateResponse template = templateService.getTemplateById(id);
        return ResponseEntity.ok(ApiResponse.data(template));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<NotificationTemplateResponse>> createTemplate(@RequestBody NotificationTemplateRequest request) {
        log.info("Admin creating template: {}", request.getCode());
        NotificationTemplateResponse response = templateService.createTemplate(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<NotificationTemplateResponse>> updateTemplate(
            @PathVariable UUID id,
            @RequestBody NotificationTemplateRequest request) {
        
        log.info("Admin updating template: {}", id);
        NotificationTemplateResponse response = templateService.updateTemplate(id, request);
        return ResponseEntity.ok(ApiResponse.data(response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTemplate(@PathVariable UUID id) {
        log.info("Admin deleting template: {}", id);
        templateService.deleteTemplate(id);
        return ResponseEntity.noContent().build();
    }
}
