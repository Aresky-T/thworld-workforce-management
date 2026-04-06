package com.thworld.common_service.controller;

import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.security.DynamicSecurityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/security")
@RequiredArgsConstructor
public class SecurityAdminController {

    private final DynamicSecurityService dynamicSecurityService;

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<Void>> refresh() {
        dynamicSecurityService.refreshPermissionCache();
        return ResponseEntity.ok(ApiResponse.success("Permission cache refreshed"));
    }

    @GetMapping("/permission-cache")
    public ResponseEntity<ApiResponse<?>> getPermissionCache() {
        return ResponseEntity.ok(ApiResponse.data(dynamicSecurityService.getPermissionCache()));
    }
}
