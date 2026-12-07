package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.device.UpdateDeviceBlockForm;
import com.thworld.auth_service.dto.device.UpdateDeviceNameForm;
import com.thworld.auth_service.dto.device.UpdateDeviceTrustForm;
import com.thworld.auth_service.dto.device.UserDeviceResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.security.DeviceContextParser;
import com.thworld.auth_service.security.SecurityUser;
import com.thworld.auth_service.service.device.UserDeviceService;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.auth_service.util.Messages;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class UserDeviceController {

    private final UserDeviceService userDeviceService;
    private final UserService userService;
    private final DeviceContextParser deviceContextParser;
    private final Messages messages;

    // -------------------------------------------------------------------------
    // Self-Service APIs (Người dùng quản lý thiết bị của chính mình - P1)
    // -------------------------------------------------------------------------

    @GetMapping("/devices/me")
    public ResponseEntity<ApiResponse<List<UserDeviceResponse>>> getMyDevices(Authentication authentication) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("GET /api/v1/devices/me for userId: {}", userId);
        return ResponseEntity.ok(ApiResponse.data(userDeviceService.getMyDevices(userId, currentClientDeviceId)));
    }

    @PatchMapping("/devices/me/{deviceId}/name")
    public ResponseEntity<ApiResponse<UserDeviceResponse>> renameMyDevice(
            Authentication authentication,
            @PathVariable UUID deviceId,
            @Valid @RequestBody UpdateDeviceNameForm form
    ) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("PATCH /api/v1/devices/me/{}/name for userId: {}", deviceId, userId);
        UserDeviceResponse updated = userDeviceService.renameMyDevice(
                userId, deviceId, form.getDeviceName(), currentClientDeviceId
        );
        return ResponseEntity.ok(ApiResponse.data(updated));
    }

    @PatchMapping("/devices/me/{deviceId}/trust")
    public ResponseEntity<ApiResponse<UserDeviceResponse>> updateMyDeviceTrust(
            Authentication authentication,
            @PathVariable UUID deviceId,
            @Valid @RequestBody UpdateDeviceTrustForm form
    ) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("PATCH /api/v1/devices/me/{}/trust for userId: {}", deviceId, userId);
        UserDeviceResponse updated = userDeviceService.updateMyDeviceTrust(
                userId, deviceId, form.getIsTrusted(), currentClientDeviceId
        );
        return ResponseEntity.ok(ApiResponse.data(updated));
    }

    @PostMapping("/devices/me/{deviceId}/revoke")
    public ResponseEntity<ApiResponse<Void>> revokeMyDevice(
            Authentication authentication,
            @PathVariable UUID deviceId
    ) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("POST /api/v1/devices/me/{}/revoke for userId: {}", deviceId, userId);
        userDeviceService.revokeMyDeviceSessions(userId, deviceId, currentClientDeviceId);
        return ResponseEntity.ok(ApiResponse.success("Đã đăng xuất thiết bị thành công."));
    }

    @PostMapping("/devices/me/revoke-others")
    public ResponseEntity<ApiResponse<Integer>> revokeOtherDevices(Authentication authentication) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("POST /api/v1/devices/me/revoke-others for userId: {}", userId);
        int revokedCount = userDeviceService.revokeOtherDevicesSessions(userId, currentClientDeviceId);
        return ResponseEntity.ok(ApiResponse.success("Đã đăng xuất tất cả thiết bị khác.", revokedCount));
    }

    @DeleteMapping("/devices/me/{deviceId}")
    public ResponseEntity<ApiResponse<Void>> deleteMyDevice(
            Authentication authentication,
            @PathVariable UUID deviceId
    ) {
        UUID userId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("DELETE /api/v1/devices/me/{} for userId: {}", deviceId, userId);
        userDeviceService.deleteMyDevice(userId, deviceId, currentClientDeviceId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa thiết bị khỏi lịch sử."));
    }

    // -------------------------------------------------------------------------
    // Admin Management APIs (Quản trị viên giám sát & khóa thiết bị - P2)
    // -------------------------------------------------------------------------

    @GetMapping("/users/{userId}/devices")
    public ResponseEntity<ApiResponse<List<UserDeviceResponse>>> getUserDevices(
            Authentication authentication,
            @PathVariable UUID userId
    ) {
        UUID currentAdminUserId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("GET /api/v1/users/{}/devices by admin {}", userId, currentAdminUserId);
        return ResponseEntity.ok(ApiResponse.data(
                userDeviceService.getUserDevicesForAdmin(userId, currentAdminUserId, currentClientDeviceId)
        ));
    }

    @PatchMapping("/users/{userId}/devices/{deviceId}/block")
    public ResponseEntity<ApiResponse<UserDeviceResponse>> updateDeviceBlockStatus(
            Authentication authentication,
            @PathVariable UUID userId,
            @PathVariable UUID deviceId,
            @Valid @RequestBody UpdateDeviceBlockForm form
    ) {
        UUID currentAdminUserId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("PATCH /api/v1/users/{}/devices/{}/block -> isBlocked={} by admin {}", userId, deviceId, form.getIsBlocked(), currentAdminUserId);
        UserDeviceResponse updated = userDeviceService.updateDeviceBlockStatus(
                userId, deviceId, form.getIsBlocked(), currentAdminUserId, currentClientDeviceId
        );
        return ResponseEntity.ok(ApiResponse.data(updated));
    }

    @PostMapping("/users/{userId}/devices/{deviceId}/revoke")
    public ResponseEntity<ApiResponse<Void>> revokeUserDeviceByAdmin(
            Authentication authentication,
            @PathVariable UUID userId,
            @PathVariable UUID deviceId
    ) {
        UUID currentAdminUserId = extractCurrentUserId(authentication);
        String currentClientDeviceId = resolveClientDeviceId();
        log.info("POST /api/v1/users/{}/devices/{}/revoke by admin {}", userId, deviceId, currentAdminUserId);
        userDeviceService.revokeUserDeviceSessionsByAdmin(
                userId, deviceId, currentAdminUserId, currentClientDeviceId
        );
        return ResponseEntity.ok(ApiResponse.success("Đã cưỡng chế đăng xuất thiết bị của người dùng."));
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private UUID extractCurrentUserId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.access_denied"));
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof SecurityUser securityUser && securityUser.getId() != null) {
            return securityUser.getId();
        }
        User user = userService.getUserByUsername(authentication.getName());
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_user_id"));
        }
        return user.getId();
    }

    private String resolveClientDeviceId() {
        DeviceContext context = deviceContextParser.resolveCurrentContext();
        return context != null ? context.getDeviceId() : null;
    }
}
