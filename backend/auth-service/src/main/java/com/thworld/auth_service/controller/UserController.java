package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.user.UserCreateForm;
import com.thworld.auth_service.dto.user.UserFilter;
import com.thworld.auth_service.dto.user.UserUpdateForm;
import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.user.UserDetails;
import com.thworld.auth_service.dto.user.UserResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.service.group.GroupService;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.service.staff.StaffService;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.auth_service.util.Messages;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

import com.thworld.auth_service.service.mail.AuthMailService;

@Slf4j
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final AuthMailService authMailService;
    private final StaffService staffService;
    private final UserSessionService sessionService;
    private final Messages messages;
    private final GroupService groupService;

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
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.data(userService.createAndReturnDTO(form)));
    }

    /**
     * PUT /api/v1/users/{id} - Update user
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> update(
            @PathVariable UUID id, @Valid @RequestBody UserUpdateForm form
    ) {
        log.info("PUT /api/v1/users/{}", id);
        return ResponseEntity.ok(ApiResponse.data(userService.updateAndReturnDTO(id, form)));
    }

    /**
     * DELETE /api/v1/users/{id} - Delete user
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable UUID id) {
        log.info("DELETE /api/v1/users/{}", id);
        User user = userService.getUserById(id);
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_user_id"));
        }
        if (staffService.existsStaffByAccountId(id) || groupService.existsGroupByUserId(id)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_used_in_system"));
        }
        userService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("User deleted successfully"));
    }

    @PostMapping("/{id}/send-onboard-email")
    public ResponseEntity<ApiResponse<Void>> sendOnboardEmail(@PathVariable UUID id) {
        log.info("POST /api/v1/users/{}/send-onboard-email", id);
        com.thworld.auth_service.entity.User user = userService.getUserById(id);
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_not_found_by_id", id));
        }
        authMailService.sendAccountInfoEmail(user.getEmail(), user.getFullName(), user.getUsername());
        return ResponseEntity.ok(ApiResponse.success("Account info email sent successfully"));
    }

    @PostMapping("/{id}/regenerate-password")
    public ResponseEntity<ApiResponse<String>> regeneratePassword(@PathVariable UUID id) {
        log.info("POST /api/v1/users/{}/regenerate-password", id);
        String rawPassword = userService.regeneratePassword(id);
        return ResponseEntity.ok(ApiResponse.success("Password regenerated successfully", rawPassword));
    }
}
