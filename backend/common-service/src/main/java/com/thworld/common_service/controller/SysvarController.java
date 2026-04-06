package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.sysvar.SysvarCreateForm;
import com.thworld.common_service.dto.request.sysvar.SysvarFilter;
import com.thworld.common_service.dto.request.sysvar.SysvarUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.sysvar.SysvarDetails;
import com.thworld.common_service.dto.response.sysvar.SysvarResponse;
import com.thworld.common_service.service.sysvar.SysvarService;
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
@RequestMapping("/api/v1/sysvars")
@RequiredArgsConstructor
public class SysvarController {

    private final SysvarService sysvarService;

    /**
     * GET /api/v1/sysvars - Get all sysvars with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<SysvarResponse>>> getAll(Pageable pageable, SysvarFilter filter) {
        log.info("GET /api/v1/sysvars");
        return ResponseEntity.ok(ApiResponse.data(sysvarService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/sysvars/{id} - Get sysvar by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SysvarDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/sysvars/{}", id);
        return ResponseEntity.ok(ApiResponse.data(sysvarService.getById(id)));
    }

    /**
     * POST /api/v1/sysvars - Create new sysvar
     */
    @PostMapping
    public ResponseEntity<ApiResponse<SysvarResponse>> create(@Valid @RequestBody SysvarCreateForm form) {
        log.info("POST /api/v1/sysvars");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(sysvarService.create(form)));
    }

    /**
     * PUT /api/v1/sysvars/{id} - Update sysvar
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SysvarResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody SysvarUpdateForm form) {
        log.info("PUT /api/v1/sysvars/{}", id);
        return ResponseEntity.ok(ApiResponse.data(sysvarService.update(id, form)));
    }

    /**
     * DELETE /api/v1/sysvars/{id} - Delete sysvar
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/sysvars/{}", id);
        sysvarService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Sysvar deleted successfully"));
    }
}
