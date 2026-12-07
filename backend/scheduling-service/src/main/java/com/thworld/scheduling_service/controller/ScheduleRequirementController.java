package com.thworld.scheduling_service.controller;

import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementCreateForm;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementFilter;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementResponse;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementUpdateForm;
import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.idempotency.annotation.Idempotent;
import com.thworld.scheduling_service.service.schedulerequirement.ScheduleRequirementService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/schedule-requirements")
@RequiredArgsConstructor
public class ScheduleRequirementController {
    private final ScheduleRequirementService scheduleRequirementService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<ScheduleRequirementResponse>>> getAllRequirements(
            Pageable pageable, ScheduleRequirementFilter filter) {
        log.info("GET /api/v1/schedule-requirements");
        Page<ScheduleRequirement> entitiesPage = scheduleRequirementService.findAll(filter, pageable);
        List<ScheduleRequirementResponse> dtos = entitiesPage.getContent().stream()
                .map(ScheduleRequirementResponse::fromEntity).toList();
        Page<ScheduleRequirementResponse> responsePage = new PageImpl<>(dtos, pageable,
                entitiesPage.getTotalElements());
        return ResponseEntity.ok(ApiResponse.data(responsePage));
    }

    /*
     * @GetMapping("/{id}")
     * public ResponseEntity<ApiResponse<ScheduleRequirementResponse>>
     * getRequirementById(@PathVariable String id) {
     * log.info("GET /api/v1/schedule-requirements/{}", id);
     * UUID requirementId = GeneralResources.convertStringToUUID(id);
     * if (requirementId == null) {
     * return ResponseEntity.badRequest().body(ApiResponse.failure("INVALID_INPUT",
     * "Invalid ID"));
     * }
     * 
     * }
     */

    @Idempotent
    @PostMapping
    public ResponseEntity<ApiResponse<ScheduleRequirementResponse>> createRequirement(
            @Valid @RequestBody ScheduleRequirementCreateForm form) {
        log.info("POST /api/v1/schedule-requirements");
        ScheduleRequirement scheduleRequirement = scheduleRequirementService.create(form);
        return ResponseEntity.ok(ApiResponse.data(ScheduleRequirementResponse.fromEntity(scheduleRequirement)));
    }

    @Idempotent
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ScheduleRequirementResponse>> updateRequirement(
            @PathVariable("id") String id, @Valid @RequestBody ScheduleRequirementUpdateForm form) {
        log.info("PUT /api/v1/schedule-requirements/{}", id);
        UUID requirementId = UUID.fromString(id);
        ScheduleRequirement scheduleRequirement = scheduleRequirementService.update(requirementId, form);
        return ResponseEntity.ok(ApiResponse.data(ScheduleRequirementResponse.fromEntity(scheduleRequirement)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteRequirementById(@PathVariable("id") String id) {
        log.info("DELETE /api/v1/schedule-requirements/{}", id);
        UUID requirementId = UUID.fromString(id);
        scheduleRequirementService.delete(requirementId);
        return ResponseEntity.ok(ApiResponse.success("Delete requirement successfully"));
    }
}
