package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.staticcategory.StaticCategoryCreateForm;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryFilter;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryDetails;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryResponse;
import com.thworld.common_service.service.staticcategory.StaticCategoryService;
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
@RequestMapping("/api/v1/static-categories")
@RequiredArgsConstructor
public class StaticCategoryController {

    private final StaticCategoryService staticCategoryService;

    /**
     * GET /api/v1/static-categories - Get all static categories with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StaticCategoryResponse>>> getAll(Pageable pageable, StaticCategoryFilter filter) {
        log.info("GET /api/v1/static-categories");
        return ResponseEntity.ok(ApiResponse.data(staticCategoryService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/static-categories/{id} - Get static category by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaticCategoryDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/static-categories/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staticCategoryService.getById(id)));
    }

    /**
     * POST /api/v1/static-categories - Create new static category
     */
    @PostMapping
    public ResponseEntity<ApiResponse<StaticCategoryResponse>> create(@Valid @RequestBody StaticCategoryCreateForm form) {
        log.info("POST /api/v1/static-categories");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(staticCategoryService.create(form)));
    }

    /**
     * PUT /api/v1/static-categories/{id} - Update static category
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaticCategoryResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody StaticCategoryUpdateForm form) {
        log.info("PUT /api/v1/static-categories/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staticCategoryService.update(id, form)));
    }

    /**
     * DELETE /api/v1/static-categories/{id} - Delete static category
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/static-categories/{}", id);
        staticCategoryService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Static category deleted successfully"));
    }
}
