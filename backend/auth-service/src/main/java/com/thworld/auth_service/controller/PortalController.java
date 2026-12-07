package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.portal.PortalCreateForm;
import com.thworld.auth_service.dto.portal.PortalResponse;
import com.thworld.auth_service.dto.portal.PortalUpdateForm;
import com.thworld.auth_service.service.portal.PortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/portals")
@RequiredArgsConstructor
public class PortalController {

    private final PortalService portalService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<PortalResponse>>> getAll(Pageable pageable) {
        log.info("GET /api/v1/portals");
        return ResponseEntity.ok(ApiResponse.data(portalService.getAll(pageable)));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<PortalResponse>>> getActivePortals() {
        log.info("GET /api/v1/portals/active");
        return ResponseEntity.ok(ApiResponse.data(portalService.getActivePortals()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PortalResponse>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/portals/{}", id);
        return ResponseEntity.ok(ApiResponse.data(portalService.getById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PortalResponse>> create(@Valid @RequestBody PortalCreateForm form) {
        log.info("POST /api/v1/portals");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(portalService.create(form)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PortalResponse>> update(@PathVariable UUID id, @Valid @RequestBody PortalUpdateForm form) {
        log.info("PUT /api/v1/portals/{}", id);
        return ResponseEntity.ok(ApiResponse.data(portalService.update(id, form)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/portals/{}", id);
        portalService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Portal deleted successfully"));
    }
}
