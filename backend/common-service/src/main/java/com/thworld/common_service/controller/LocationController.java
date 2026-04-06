package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.location.LocationCreateForm;
import com.thworld.common_service.dto.request.location.LocationFilter;
import com.thworld.common_service.dto.request.location.LocationUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.location.LocationDetails;
import com.thworld.common_service.dto.response.location.LocationResponse;
import com.thworld.common_service.service.location.LocationService;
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
@RequestMapping("/api/v1/locations")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    /**
     * GET /api/v1/locations - Get all locations with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<LocationResponse>>> getAll(Pageable pageable, LocationFilter filter) {
        log.info("GET /api/v1/locations");
        return ResponseEntity.ok(ApiResponse.data(locationService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/locations/{id} - Get location by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<LocationDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/locations/{}", id);
        return ResponseEntity.ok(ApiResponse.data(locationService.getById(id)));
    }

    /**
     * POST /api/v1/locations - Create new location
     */
    @PostMapping
    public ResponseEntity<ApiResponse<LocationResponse>> create(@Valid @RequestBody LocationCreateForm form) {
        log.info("POST /api/v1/locations");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(locationService.create(form)));
    }

    /**
     * PUT /api/v1/locations/{id} - Update location
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<LocationResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody LocationUpdateForm form) {
        log.info("PUT /api/v1/locations/{}", id);
        return ResponseEntity.ok(ApiResponse.data(locationService.update(id, form)));
    }

    /**
     * DELETE /api/v1/locations/{id} - Delete location
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/locations/{}", id);
        locationService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Location deleted successfully"));
    }
}
