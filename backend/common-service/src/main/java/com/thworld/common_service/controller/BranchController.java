package com.thworld.common_service.controller;

import com.thworld.common_service.dto.branch.BranchCreateForm;
import com.thworld.common_service.dto.branch.BranchFilter;
import com.thworld.common_service.dto.branch.BranchUpdateForm;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.branch.BranchDetails;
import com.thworld.common_service.dto.branch.BranchResponse;
import com.thworld.common_service.service.branch.BranchService;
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
@RequestMapping("/api/v1/branches")
@RequiredArgsConstructor
public class BranchController {

    private final BranchService branchService;

    /**
     * GET /api/v1/branches - Get all branches with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<BranchResponse>>> getAll(Pageable pageable, BranchFilter filter) {
        log.info("GET /api/v1/branches");
        return ResponseEntity.ok(ApiResponse.data(branchService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/branches/{id} - Get branch by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BranchDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/branches/{}", id);
        return ResponseEntity.ok(ApiResponse.data(branchService.getById(id)));
    }

    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<BranchDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/branches/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(branchService.getByCode(code)));
    }

    /**
     * POST /api/v1/branches - Create new branch
     */
    @PostMapping
    public ResponseEntity<ApiResponse<BranchResponse>> create(@Valid @RequestBody BranchCreateForm form) {
        log.info("POST /api/v1/branches");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(branchService.create(form)));
    }

    /**
     * PUT /api/v1/branches/{id} - Update branch
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<BranchResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody BranchUpdateForm form) {
        log.info("PUT /api/v1/branches/{}", id);
        return ResponseEntity.ok(ApiResponse.data(branchService.update(id, form)));
    }

    /**
     * DELETE /api/v1/branches/{id} - Delete branch
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/branches/{}", id);
        branchService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Branch deleted successfully"));
    }
}
