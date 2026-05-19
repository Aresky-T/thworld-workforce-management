package com.thworld.common_service.controller;

import com.thworld.common_service.dto.skill.SkillCreateForm;
import com.thworld.common_service.dto.skill.SkillFilter;
import com.thworld.common_service.dto.skill.SkillUpdateForm;
import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.skill.SkillDetails;
import com.thworld.common_service.dto.skill.SkillResponse;
import com.thworld.common_service.service.skill.SkillService;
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
@RequestMapping("/api/v1/skills")
@RequiredArgsConstructor
public class SkillController {

    private final SkillService skillService;

    /**
     * GET /api/v1/skills - Get all skills with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<SkillResponse>>> getAll(Pageable pageable, SkillFilter filter) {
        log.info("GET /api/v1/skills");
        return ResponseEntity.ok(ApiResponse.data(skillService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/skills/{id} - Get skill by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SkillDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/skills/{}", id);
        return ResponseEntity.ok(ApiResponse.data(skillService.getById(id)));
    }

    /**
     * Get /api/v1/skills/code/{code} - Get skill by code
     **/
    @GetMapping("/code/{code}")
    public ResponseEntity<ApiResponse<SkillDetails>> getByCode(@PathVariable String code) {
        log.info("GET /api/v1/skills/code/{}", code);
        return ResponseEntity.ok(ApiResponse.data(skillService.getByCode(code)));
    }

    /**
     * POST /api/v1/skills - Create new skill
     */
    @PostMapping
    public ResponseEntity<ApiResponse<SkillResponse>> create(@Valid @RequestBody SkillCreateForm form) {
        log.info("POST /api/v1/skills");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(skillService.create(form)));
    }

    /**
     * POST /api/v1/skills/multi - Create new list of skill
     */
    @PostMapping("/batch")
    public ResponseEntity<ApiResponse<?>> createMultiple(@Valid @RequestBody List<@Valid SkillCreateForm> dataList) {
        log.info("POST /api/v1/skills/batch");
        var responseData = skillService.createBatch(dataList);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(responseData));
    }

    /**
     * PUT /api/v1/skills/{id} - Update skill
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SkillResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody SkillUpdateForm form) {
        log.info("PUT /api/v1/skills/{}", id);
        return ResponseEntity.ok(ApiResponse.data(skillService.update(id, form)));
    }

    /**
     * DELETE /api/v1/skills/{id} - Delete skill
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/skills/{}", id);
        skillService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Skill deleted successfully"));
    }
}
