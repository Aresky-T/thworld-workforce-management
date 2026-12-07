package com.thworld.common_service.controller;

import com.thworld.common_service.dto.staff.*;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.service.staff.StaffService;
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
@RequestMapping("/api/v1/staffs")
@RequiredArgsConstructor
public class StaffController {

    private final StaffService staffService;

    /**
     * GET /api/v1/staffs - Get all staffs with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> getAll(Pageable pageable, StaffFilter filter) {
        log.info("GET /api/v1/staffs");
        return ResponseEntity.ok(ApiResponse.data(staffService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/staffs - Get all staffs with pagination
     */
    @GetMapping("/branch/{branchId}/details")
    public ResponseEntity<ApiResponse<List<StaffDetails>>> getAllByBranchIdWithDetails(@PathVariable UUID branchId) {
        log.info("GET /api/v1/staffs/branch/{branchId}/details");
        return ResponseEntity.ok(ApiResponse.data(staffService.getAllByBranchIdWithDetails(branchId)));
    }

    /**
     * GET /api/v1/staffs/{id} - Get staff by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/staffs/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffService.getById(id)));
    }

    /*
    * GET /api/v1/staffs/code/{code} - Get staff by Code
    */
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<StaffDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/staffs/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(staffService.getByCode(code)));
    }

    /**
     * GET /api/v1/staffs/account/{accountId} - Get staff by accountId
     */
    @GetMapping("/account/{accountId}")
    public ResponseEntity<ApiResponse<StaffDetails>> getByAccountId(@PathVariable String accountId) {
        log.info("GET /api/v1/staff/account/{}", accountId);
        return ResponseEntity.ok(ApiResponse.data(staffService.getByAccountId(UUID.fromString(accountId))));
    }

    /**
     * POST /api/v1/staffs - Create new staff
     */
    @PostMapping
    public ResponseEntity<ApiResponse<StaffResponse>> create(@Valid @RequestBody StaffCreateForm form) {
        log.info("POST /api/v1/staffs");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(staffService.create(form)));
    }

    @PostMapping("/{staffId}/account")
    public ResponseEntity<ApiResponse<StaffAccountResponse>> createStaffAccount(
            @PathVariable UUID staffId,
            @Valid @RequestBody StaffAccountCreateForm form) {
        log.info("POST /api/v1/staffs/{}/account with username: {}", staffId, form.getUsername());
        StaffAccountResponse accountResponse = staffService.createStaffAccount(staffId, form);
        return ResponseEntity.ok(ApiResponse.data(accountResponse));
    }

    /**
     * PUT /api/v1/staffs/{id} - Update staff
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody StaffUpdateForm form) {
        log.info("PUT /api/v1/staffs/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffService.update(id, form)));
    }

    @PatchMapping("/position")
    public ResponseEntity<ApiResponse<StaffDetails>> updatePosition(@RequestBody StaffPositionUpdateForm form) {
        log.info("PATCH /api/v1/staffs/position");
        return ResponseEntity.ok(ApiResponse.data(staffService.updatePosition(form)));
    }

    /**
     * DELETE /api/v1/staffs/{id} - Delete staff
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/staffs/{}", id);
        staffService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Staff deleted successfully"));
    }
}
