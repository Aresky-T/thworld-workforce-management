package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.apiconnection.ApiConnectionCreateForm;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionFilter;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionDetails;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionResponse;
import com.thworld.common_service.service.apiconnection.ApiConnectionService;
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
//@CrossOrigin("*")
@RestController
@RequestMapping("/api/v1/api-connections")
@RequiredArgsConstructor
public class ApiConnectionController {

    private final ApiConnectionService apiConnectionService;

    /**
     * GET /api/v1/api-connections - Get all api connections with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ApiConnectionResponse>>> getAll(Pageable pageable, ApiConnectionFilter filter) {
        log.info("GET /api/v1/api-connections");
        return ResponseEntity.ok(ApiResponse.data(apiConnectionService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/api-connections/{id} - Get api connection by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ApiConnectionDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/api-connections/{}", id);
        return ResponseEntity.ok(ApiResponse.data(apiConnectionService.getById(id)));
    }

    /**
     * POST /api/v1/api-connections - Create new api connection
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ApiConnectionResponse>> create(@Valid @RequestBody ApiConnectionCreateForm form) {
        log.info("POST /api/v1/api-connections");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(apiConnectionService.create(form)));
    }

    /**
     * PUT /api/v1/api-connections/{id} - Update api connection
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ApiConnectionResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody ApiConnectionUpdateForm form) {
        log.info("PUT /api/v1/api-connections/{}", id);
        return ResponseEntity.ok(ApiResponse.data(apiConnectionService.update(id, form)));
    }

    /**
     * DELETE /api/v1/api-connections/{id} - Delete api connection
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/api-connections/{}", id);
        apiConnectionService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Api connection deleted successfully"));
    }
}
