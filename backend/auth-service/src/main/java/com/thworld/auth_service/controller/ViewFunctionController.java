package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.viewfunction.*;
import com.thworld.auth_service.service.viewfunction.ViewFunctionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/view-functions")
@RequiredArgsConstructor
public class ViewFunctionController {

    private final ViewFunctionService viewFunctionService;

    /**
     * GET /api/v1/view-functionss - Get all wf functions with pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ViewFunctionResponse>>> getAll(Pageable pageable, ViewFunctionFilter filter) {
        log.info("GET /api/v1/view-functionss");
        return ResponseEntity.ok(ApiResponse.data(viewFunctionService.getAll(pageable, filter)));
    }

    @GetMapping("/portal/{portalId}/menu-tree")
    public ResponseEntity<ApiResponse<List<MenuTreeNodeDTO>>> getMenuTree(@PathVariable UUID portalId) {
        log.info("GET /api/v1/view-functions/portal/{}/menu-tree", portalId);
        return ResponseEntity.ok(ApiResponse.data(viewFunctionService.getMenuTree(portalId)));
    }

    /**
     * GET /api/v1/view-functionss/{id} - Get wf function by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ViewFunctionDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/view-functionss/{}", id);
        return ResponseEntity.ok(ApiResponse.data(viewFunctionService.getById(id)));
    }

    /*
    *  GET /api/v1/view-functions/my-permitted-codes
    */
    @GetMapping("/permitted-codes")
    public ResponseEntity<ApiResponse<Map<String, List<String>>>> getMyPermittedCodes(
            Authentication auth, @RequestParam(required = false) String role
    ) {
        log.info("GET /api/v1/view-functions/permitted-codes");
        String username = auth.getName();
        return ResponseEntity.ok(ApiResponse.data(viewFunctionService.getPermittedViewFuncCodesByPortalCodeMap(username, role)));
    }

    /**
     * POST /api/v1/view-functionss - Create new wf function
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ViewFunctionDetails>> create(@Valid @RequestBody ViewFunctionCreateForm form) {
        log.info("POST /api/v1/view-functionss");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(viewFunctionService.create(form)));
    }

    /**
     * PUT /api/v1/view-functionss/{id} - Update wf function
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ViewFunctionDetails>> update(@PathVariable UUID id, @Valid @RequestBody ViewFunctionUpdateForm form) {
        log.info("PUT /api/v1/view-functionss/{}", id);
        return ResponseEntity.ok(ApiResponse.data(viewFunctionService.update(id, form)));
    }

    /**
     * DELETE /api/v1/view-functionss/{id} - Delete wf function
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/view-functionss/{}", id);
        viewFunctionService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Wf function deleted successfully"));
    }
}