package com.thworld.common_service.controller;

import com.thworld.common_service.dto.zone.ZoneCreateForm;
import com.thworld.common_service.dto.zone.ZoneFilter;
import com.thworld.common_service.dto.zone.ZoneUpdateForm;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.zone.ZoneDetails;
import com.thworld.common_service.dto.zone.ZoneResponse;
import com.thworld.common_service.service.zone.ZoneService;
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
@RequestMapping("/api/v1/zones")
@RequiredArgsConstructor
public class ZoneController {

    private final ZoneService zoneService;

    /**
     * GET /api/v1/zones - Get all zones with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ZoneResponse>>> getAll(Pageable pageable, ZoneFilter filter) {
        log.info("GET /api/v1/zones");
        return ResponseEntity.ok(ApiResponse.data(zoneService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/zones/{id} - Get zone by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ZoneDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/zones/{}", id);
        return ResponseEntity.ok(ApiResponse.data(zoneService.getById(id)));
    }

    /**
     * GET /api/v1/zones/code{code} - Get zone by code
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<ZoneDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/zones/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(zoneService.getByCode(code)));
    }

    /**
     * POST /api/v1/zones - Create new zone
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ZoneResponse>> create(@Valid @RequestBody ZoneCreateForm form) {
        log.info("POST /api/v1/zones");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(zoneService.create(form)));
    }

    /**
     * PUT /api/v1/zones/{id} - Update zone
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ZoneResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody ZoneUpdateForm form) {
        log.info("PUT /api/v1/zones/{}", id);
        return ResponseEntity.ok(ApiResponse.data(zoneService.update(id, form)));
    }

    /**
     * DELETE /api/v1/zones/{id} - Delete zone
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/zones/{}", id);
        zoneService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Zone deleted successfully"));
    }
}
