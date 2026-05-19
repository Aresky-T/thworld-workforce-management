package com.thworld.common_service.controller;

import com.thworld.common_service.dto.staffcontract.StaffContractCreateForm;
import com.thworld.common_service.dto.staffcontract.StaffContractFilter;
import com.thworld.common_service.dto.staffcontract.StaffContractUpdateForm;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.staffcontract.StaffContractDetails;
import com.thworld.common_service.dto.staffcontract.StaffContractResponse;
import com.thworld.common_service.service.staffcontract.StaffContractService;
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
@RequestMapping("/api/v1/staff-contracts")
@RequiredArgsConstructor
public class StaffContractController {

    private final StaffContractService staffContractService;

    /**
     * GET /api/v1/staff-contracts - Get all staff contracts with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StaffContractResponse>>> getAll(Pageable pageable, StaffContractFilter filter) {
        log.info("GET /api/v1/staff-contracts");
        return ResponseEntity.ok(ApiResponse.data(staffContractService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/staff-contracts/{id} - Get staff contract by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffContractDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/staff-contracts/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffContractService.getById(id)));
    }

    /**
     * POST /api/v1/staff-contracts - Create new staff contract
     */
    @PostMapping
    public ResponseEntity<ApiResponse<StaffContractResponse>> create(@Valid @RequestBody StaffContractCreateForm form) {
        log.info("POST /api/v1/staff-contracts");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(staffContractService.create(form)));
    }

    /**
     * PUT /api/v1/staff-contracts/{id} - Update staff contract
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffContractResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody StaffContractUpdateForm form) {
        log.info("PUT /api/v1/staff-contracts/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffContractService.update(id, form)));
    }

    /**
     * PATCH /api/v1/staff-contracts/status/{id} - Update staff contract status
     */
    @PatchMapping("/status/{id}")
    public ResponseEntity<ApiResponse<StaffContractResponse>> updateStatus(
            @PathVariable UUID id,
            @RequestParam String status
    ) {
        log.info("PUT /api/v1/staff-contracts/status/{}", status);
        return ResponseEntity.ok(ApiResponse.data(staffContractService.updateContractStatus(id, status)));
    }

    /**
     * DELETE /api/v1/staff-contracts/{id} - Delete staff contract
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/staff-contracts/{}", id);
        staffContractService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Staff contract deleted successfully"));
    }
}
