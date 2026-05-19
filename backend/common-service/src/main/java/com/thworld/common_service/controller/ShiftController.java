package com.thworld.common_service.controller;

import com.thworld.common_service.dto.shift.ShiftCreateForm;
import com.thworld.common_service.dto.shift.ShiftFilter;
import com.thworld.common_service.dto.shift.ShiftUpdateForm;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.shift.ShiftDetails;
import com.thworld.common_service.dto.shift.ShiftResponse;
import com.thworld.common_service.service.shift.ShiftService;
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
@RequestMapping("/api/v1/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;

    /**
     * GET /api/v1/shifts - Get all shifts with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ShiftResponse>>> getAll(Pageable pageable, ShiftFilter filter) {
        log.info("GET /api/v1/shifts");
        return ResponseEntity.ok(ApiResponse.data(shiftService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/shifts/{id} - Get shift by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ShiftDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/shifts/{}", id);
        return ResponseEntity.ok(ApiResponse.data(shiftService.getById(id)));
    }

    /**
     * POST /api/v1/shifts - Create new shift
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ShiftResponse>> create(@Valid @RequestBody ShiftCreateForm form) {
        log.info("POST /api/v1/shifts");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(shiftService.create(form)));
    }

    /**
     * PUT /api/v1/shifts/{id} - Update shift
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ShiftResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody ShiftUpdateForm form) {
        log.info("PUT /api/v1/shifts/{}", id);
        return ResponseEntity.ok(ApiResponse.data(shiftService.update(id, form)));
    }

    /**
     * DELETE /api/v1/shifts/{id} - Delete shift
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/shifts/{}", id);
        shiftService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Shift deleted successfully"));
    }
}
