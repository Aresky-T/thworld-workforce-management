package com.thworld.common_service.controller;

import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.dto.notification.*;
import com.thworld.common_service.security.SecurityUser;
import com.thworld.common_service.service.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<NotificationResponse>>> getNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        
        UUID userId = getAuthenticatedUserId();
        log.info("Fetching notifications for user: {}, unreadOnly={}", userId, unreadOnly);
        Pageable pageable = PageRequest.of(page, size);
        Page<NotificationResponse> result = notificationService.getNotifications(userId, unreadOnly, pageable);
        return ResponseEntity.ok(ApiResponse.data(result));
    }

    @GetMapping("/unseen-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnseenCount() {
        UUID userId = getAuthenticatedUserId();
        long count = notificationService.getUnseenCount(userId);
        return ResponseEntity.ok(ApiResponse.data(Map.of("count", count)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnreadCount() {
        UUID userId = getAuthenticatedUserId();
        long count = notificationService.getUnreadCount(userId);
        return ResponseEntity.ok(ApiResponse.data(Map.of("count", count)));
    }

    @PatchMapping("/{id}/seen")
    public ResponseEntity<ApiResponse<Void>> markSeen(@PathVariable UUID id) {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} marking notification {} as seen", userId, id);
        notificationService.markSeen(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/seen")
    public ResponseEntity<ApiResponse<?>> markSeen(@RequestBody List<UUID> ids) {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} marking notification as seen", userId);
        long seenCount = notificationService.markSeen(ids, userId);
        return ResponseEntity.ok(ApiResponse.data(seenCount));
    }

    @PatchMapping("/seen-all")
    public ResponseEntity<ApiResponse<Void>> markAllSeen() {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} marking all notifications as seen", userId);
        notificationService.markAllSeen(userId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable UUID id) {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} marking notification {} as read", userId, id);
        notificationService.markRead(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllRead() {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} marking all notifications as read", userId);
        notificationService.markAllRead(userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNotification(@PathVariable UUID id) {
        UUID userId = getAuthenticatedUserId();
        log.info("User {} deleting notification {}", userId, id);
        notificationService.deleteNotification(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<ApiResponse<List<NotificationPreferenceResponse>>> getPreferences() {
        UUID userId = getAuthenticatedUserId();
        log.info("Fetching preferences for user: {}", userId);
        List<NotificationPreferenceResponse> preferences = notificationService.getPreferences(userId);
        return ResponseEntity.ok(ApiResponse.data(preferences));
    }

    @PutMapping("/preferences")
    public ResponseEntity<ApiResponse<Void>> updatePreferences(@RequestBody List<UpdatePreferenceRequest> requests) {
        UUID userId = getAuthenticatedUserId();
        log.info("Updating preferences for user: {}", userId);
        notificationService.updatePreferences(userId, requests);
        return ResponseEntity.noContent().build();
    }

    private UUID getAuthenticatedUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof SecurityUser securityUser) {
            return securityUser.getId();
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
    }
}
