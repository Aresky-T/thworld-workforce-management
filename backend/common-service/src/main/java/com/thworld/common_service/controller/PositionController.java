package com.thworld.common_service.controller;

import com.thworld.common_service.dto.position.*;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.staff.StaffResponse;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.service.position.PositionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;


@Slf4j
@RestController
@RequestMapping("/api/v1/positions")
@RequiredArgsConstructor
public class PositionController {

    private final PositionService positionService;

    /**
     * GET /api/v1/positions - Get all positions with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<PositionResponse>>> getAll(Pageable pageable, PositionFilter filter) {
        log.info("GET /api/v1/positions");
        return ResponseEntity.ok(ApiResponse.data(positionService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/positions/{id} - Get position by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PositionDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/positions/{}", id);
        return ResponseEntity.ok(ApiResponse.data(positionService.getById(id)));
    }

    /**
     * GET /api/v1/positions/code/{code} - Get position by code
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<PositionDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/positions/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(positionService.getByCode(code)));
    }

    /**
     * POST /api/v1/positions - Create new position
     */
    @PostMapping
    public ResponseEntity<ApiResponse<PositionResponse>> create(@Valid @RequestBody PositionCreateForm form) {
        log.info("POST /api/v1/positions");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(positionService.create(form)));
    }

    /**
     * PUT /api/v1/positions/{id} - Update position
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PositionResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody PositionUpdateForm form) {
        log.info("PUT /api/v1/positions/{}", id);
        return ResponseEntity.ok(ApiResponse.data(positionService.update(id, form)));
    }

    /**
     * DELETE /api/v1/positions/{id} - Delete position
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/positions/{}", id);
        positionService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Position deleted successfully"));
    }

    @DeleteMapping("/code/{code}")
    public ResponseEntity<ApiResponse<Void>> deleteByCode(@PathVariable String code) {
        log.info("DELETE /api/v1/positions/code/{}", code);
        positionService.deleteByCode(code);
        return ResponseEntity.ok(ApiResponse.success("Position deleted successfully"));
    }

    @GetMapping("/staffs")
    public ResponseEntity<ApiResponse<Page<StaffResponse>>> getAllStaffsByPosition(
        @RequestParam String positionId, Pageable pageable
    ) {
        log.info("GET /api/v1/positions/staffs?positionId={}", positionId);
        UUID uuid = UUID.fromString(positionId);
        Page<Staff> staffPage = positionService.getAllStaffsByPosition(uuid, pageable);
        Page<StaffResponse> staffResponsePage = new PageImpl<>(
                staffPage.getContent().stream().map(StaffResponse::toDTO).toList(),
                staffPage.getPageable(), staffPage.getTotalElements()
        );
        return ResponseEntity.ok(ApiResponse.data(staffResponsePage));
    }

    @PostMapping("/staffs/single")
    public ResponseEntity<ApiResponse<?>> addSingleStaff(@Valid @RequestBody SingleStaffAddingForm form) {
        log.info("POST /api/v1/positions/staffs/single");
        positionService.addSingleStaff(form);
        return ResponseEntity.ok(ApiResponse.success("success"));
    }

    @PostMapping("/staffs/multiple")
    public ResponseEntity<ApiResponse<?>> addMultipleStaffs(@Valid @RequestBody MultipleStaffAddingForm form) {
        log.info("POST /api/v1/positions/staffs/multiple");
        positionService.addMultipleStaffs(form);
        return ResponseEntity.ok(ApiResponse.success("success"));
    }

    @DeleteMapping("/staffs/single")
    public ResponseEntity<ApiResponse<Void>> deleteSingleStaffFromPosition() {
        log.info("DELETE /api/v1/positions/staffs/single");
        return ResponseEntity.ok(ApiResponse.success("success"));
    }

    @PostMapping("/skills/single")
    public ResponseEntity<ApiResponse<?>> addSingleSkill(@Valid @RequestBody SingleSkillAddingForm form) {
        log.info("DELETE /api/v1/positions/skills/single");
        return ResponseEntity.ok(ApiResponse.data(positionService.addSingleSkill(form)));
    }

    @PostMapping("/skills/multiple")
    public ResponseEntity<ApiResponse<?>> addSingleSkill(@Valid @RequestBody MultipleSkillAddingForm form) {
        log.info("DELETE /api/v1/positions/skills/multiple");
        return ResponseEntity.ok(ApiResponse.data(positionService.addMultipleSkills(form)));
    }
}
