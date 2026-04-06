package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.wffunction.WfFunctionCreateForm;
import com.thworld.common_service.dto.request.wffunction.WfFunctionFilter;
import com.thworld.common_service.dto.request.wffunction.WfFunctionUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.wffunction.WfFunctionDetails;
import com.thworld.common_service.dto.response.wffunction.WfFunctionResponse;
import com.thworld.common_service.service.wffunction.WfFunctionService;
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
@RequestMapping("/api/v1/wf-functions")
@RequiredArgsConstructor
public class WfFunctionController {

    private final WfFunctionService wfFunctionService;

    /**
     * GET /api/v1/wf-functions - Get all wf functions with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<WfFunctionResponse>>> getAll(Pageable pageable, WfFunctionFilter filter) {
        log.info("GET /api/v1/wf-functions");
        return ResponseEntity.ok(ApiResponse.data(wfFunctionService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/wf-functions/{id} - Get wf function by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WfFunctionDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/wf-functions/{}", id);
        return ResponseEntity.ok(ApiResponse.data(wfFunctionService.getById(id)));
    }

    /**
     * POST /api/v1/wf-functions - Create new wf function
     */
    @PostMapping
    public ResponseEntity<ApiResponse<WfFunctionResponse>> create(@Valid @RequestBody WfFunctionCreateForm form) {
        log.info("POST /api/v1/wf-functions");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(wfFunctionService.create(form)));
    }

    /**
     * PUT /api/v1/wf-functions/{id} - Update wf function
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<WfFunctionResponse>> update(
            @PathVariable UUID id,
            @Valid @RequestBody WfFunctionUpdateForm form) {
        log.info("PUT /api/v1/wf-functions/{}", id);
        return ResponseEntity.ok(ApiResponse.data(wfFunctionService.update(id, form)));
    }

    /**
     * DELETE /api/v1/wf-functions/{id} - Delete wf function
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/wf-functions/{}", id);
        wfFunctionService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Wf function deleted successfully"));
    }
}
