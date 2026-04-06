package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.userbranch.UserBranchCreateForm;
import com.thworld.common_service.dto.request.userbranch.UserBranchFilter;
import com.thworld.common_service.dto.request.userbranch.UserBranchUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.userbranch.UserBranchDetails;
import com.thworld.common_service.dto.response.userbranch.UserBranchResponse;
import com.thworld.common_service.service.userbranch.UserBranchService;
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
@RequestMapping("/api/v1/user-branches")
@RequiredArgsConstructor
public class UserBranchController {

    private final UserBranchService userBranchService;

    /**
     * GET /api/v1/user-branches - Get all user branches with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<UserBranchResponse>>> getAll(
            Pageable pageable, UserBranchFilter filter
    ) {
        log.info("GET /api/v1/user-branches");
        return ResponseEntity.ok(ApiResponse.data(userBranchService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/user-branches/{id} - Get user branch by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserBranchDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/user-branches/{}", id);
        return ResponseEntity.ok(ApiResponse.data(userBranchService.getById(id)));
    }

    /**
     * GET /api/v1/user-branches/code/{code} - Get user branch by ID
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<UserBranchDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/user-branches/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(userBranchService.getByCode(code)));
    }

    /**
     * POST /api/v1/user-branches - Create new user branch
     */
    @PostMapping
    public ResponseEntity<ApiResponse<UserBranchResponse>> create(@Valid @RequestBody UserBranchCreateForm form) {
        log.info("POST /api/v1/user-branches");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(userBranchService.create(form)));
    }

    /**
     * PUT /api/v1/user-branches/{id} - Update user branch
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserBranchResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UserBranchUpdateForm form
    ) {
        log.info("PUT /api/v1/user-branches/{}", id);
        return ResponseEntity.ok(ApiResponse.data(userBranchService.update(id, form)));
    }

    /**
     * DELETE /api/v1/user-branches/{id} - Delete user branch
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/user-branches/{}", id);
        userBranchService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("User branch deleted successfully"));
    }
}
