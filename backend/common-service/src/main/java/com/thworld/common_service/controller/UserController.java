package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.user.UserCreateForm;
import com.thworld.common_service.dto.request.user.UserFilter;
import com.thworld.common_service.dto.request.user.UserUpdateForm;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.dto.response.user.UserDetails;
import com.thworld.common_service.dto.response.user.UserResponse;
import com.thworld.common_service.service.user.UserService;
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
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /**
     * GET /api/v1/users - Get all users without pagination
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<UserResponse>>> getAll(
            Pageable pageable, UserFilter filter
    ) {
        log.info("GET /api/v1/users");
        return ResponseEntity.ok(ApiResponse.data(userService.getAll(pageable, filter)));
    }

    /**
     * GET /api/v1/users/{id} - Get user by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDetails>> getById(@PathVariable UUID id) {
        log.info("GET /api/v1/users/{}", id);
        return ResponseEntity.ok(ApiResponse.data(userService.getUserDetailsById(id)));
    }

    @GetMapping("/username/{username}")
    public ResponseEntity<ApiResponse<UserDetails>> getByUsername(@PathVariable String username) {
        log.info("GET /api/v1/users/username: {}", username);
        return ResponseEntity.ok(ApiResponse.data(userService.getUserDetailsByUsername(username)));
    }

    @GetMapping("/email/{email}")
    public ResponseEntity<ApiResponse<UserDetails>> getByEmail(@PathVariable String email) {
        log.info("GET /api/v1/users/email: {}", email);
        return ResponseEntity.ok(ApiResponse.data(userService.getUserDetailsByEmail(email)));
    }

    /**
     * POST /api/v1/users - Create new user
     */
    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody UserCreateForm form) {
        log.info("POST /api/v1/users");
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(userService.create(form)));
    }

    /**
     * PUT /api/v1/users/{id} - Update user
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UserUpdateForm form
    ) {
        log.info("PUT /api/v1/users/{}", id);
        return ResponseEntity.ok(ApiResponse.data(userService.update(id, form)));
    }

    /**
     * DELETE /api/v1/users/{id} - Delete user
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/users/{}", id);
        userService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("User deleted successfully"));
    }
}
