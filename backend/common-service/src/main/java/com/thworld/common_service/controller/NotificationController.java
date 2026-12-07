package com.thworld.common_service.controller;

import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.notification.*;
import com.thworld.common_service.security.SecurityUser;
import com.thworld.common_service.service.notification.NotificationService;
import com.thworld.common_service.utils.GeneralResources;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Validated
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<NotificationResponse>>> getNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(required = false) List<String> senderTypes
    ) {
        UUID userId = getCurrentUserId();
        String userRole = getCurrentUserRole();
        Pageable pageable = PageRequest.of(page, size);
        Page<NotificationResponse> result = notificationService.getNotifications(userId, userRole, unreadOnly, pageable);
        return ResponseEntity.ok(ApiResponse.data(result));
    }

    @GetMapping("/unseen-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnseenCount() {
        UUID userId = getCurrentUserId();
        String userRole = getCurrentUserRole();
        long count = notificationService.getUnseenCount(userId, userRole);
        return ResponseEntity.ok(ApiResponse.data(Map.of("count", count)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnreadCount() {
        UUID userId = getCurrentUserId();
        String userRole = getCurrentUserRole();
        long count = notificationService.getUnreadCount(userId, userRole);
        return ResponseEntity.ok(ApiResponse.data(Map.of("count", count)));
    }

    @PatchMapping("/{id}/seen")
    public ResponseEntity<ApiResponse<Void>> markSeen(@PathVariable UUID id) {
        UUID userId = getCurrentUserId();
        notificationService.markSeen(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/seen")
    public ResponseEntity<ApiResponse<?>> markSeen(
            @RequestBody @jakarta.validation.constraints.Size(max = 100, message = "Maximum 100 notification IDs per request") List<UUID> ids
    ) {
        if (GeneralResources.isNullOrEmpty(ids)) {
            return ResponseEntity.ok(ApiResponse.data(0L));
        }
        if (ids.size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot mark more than 100 notifications at once");
        }
        UUID userId = getCurrentUserId();
        long seenCount = notificationService.markSeen(ids, userId);
        return ResponseEntity.ok(ApiResponse.data(seenCount));
    }

    @PatchMapping("/seen-all")
    public ResponseEntity<ApiResponse<Void>> markAllSeen() {
        UUID userId = getCurrentUserId();
        String userRole = getCurrentUserRole();
        notificationService.markAllSeen(userId, userRole);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable UUID id) {
        UUID userId = getCurrentUserId();
        notificationService.markRead(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllRead() {
        UUID userId = getCurrentUserId();
        String userRole = getCurrentUserRole();
        notificationService.markAllRead(userId, userRole);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNotification(@PathVariable UUID id) {
        UUID userId = getCurrentUserId();
        notificationService.deleteNotification(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<ApiResponse<List<NotificationPreferenceResponse>>> getPreferences() {
        UUID userId = getCurrentUserId();
        String role = getCurrentUserRole();
        List<NotificationPreferenceResponse> preferences = notificationService.getPreferences(userId, role);
        return ResponseEntity.ok(ApiResponse.data(preferences));
    }

    @PutMapping("/preferences")
    public ResponseEntity<ApiResponse<Void>> updatePreferences(
            @RequestBody @Size(max = 50, message = "Maximum 50 preference items per request") List<UpdatePreferenceRequest> requests
    ) {
        if (GeneralResources.isNullOrEmpty(requests)) {
            return ResponseEntity.noContent().build();
        }
        if (requests.size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot update more than 50 notification preferences at once");
        }
        UUID userId = getCurrentUserId();
        String role = getCurrentUserRole();
        notificationService.updatePreferences(userId, role, requests);
        return ResponseEntity.noContent().build();
    }

    private UUID getCurrentUserId() {
        SecurityUser securityUser = GeneralResources.getSecurityUserFromSecurityContext();
        if (securityUser != null) {
            return securityUser.getId();
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
    }

    private String getCurrentUserRole() {
        return GeneralResources.getUserRoleFromSecurityContext();
    }
}
