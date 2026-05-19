package com.thworld.common_service.controller;

import com.thworld.common_service.dto.staffskill.*;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.service.staffskill.StaffSkillService;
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
@RequestMapping("/api/v1/staff-skills")
@RequiredArgsConstructor
public class StaffSkillController {

    private final StaffSkillService staffSkillService;

    /**
     * GET /api/v1/staff-skills - Get all staff skills with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<StaffSkillResponse>>> getAll(Pageable pageable, StaffSkillFilter filter) {
        log.info("GET /api/v1/staff-skills");
        return ResponseEntity.ok(ApiResponse.data(staffSkillService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/staff-skills/{id} - Get staff skill by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffSkillDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/staff-skills/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffSkillService.getById(id)));
    }

    @PostMapping("/batch")
    public ResponseEntity<ApiResponse<Void>> addMultipleSkills(@Valid @RequestBody StaffSkillBatchRequest batchRequest) {
        log.info("POST /api/v1/staff-skills/batch");
        staffSkillService.addMultipleSkills(batchRequest);
        return ResponseEntity.ok(ApiResponse.success("success"));
    }

    /**
     * POST /api/v1/staff-skills - Create new staff skill
     */
    @PostMapping
    public ResponseEntity<ApiResponse<StaffSkillResponse>> create(@Valid @RequestBody StaffSkillCreateForm form) {
        log.info("POST /api/v1/staff-skills");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(staffSkillService.create(form)));
    }

    /**
     * PUT /api/v1/staff-skills/{id} - Update staff skill
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<StaffSkillResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody StaffSkillUpdateForm form) {
        log.info("PUT /api/v1/staff-skills/{}", id);
        return ResponseEntity.ok(ApiResponse.data(staffSkillService.update(id, form)));
    }

    /**
     * DELETE /api/v1/staff-skills/{id} - Delete staff skill
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/staff-skills/{}", id);
        staffSkillService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Staff skill deleted successfully"));
    }
}
