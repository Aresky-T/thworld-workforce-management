package com.thworld.auth_service.service.device;

import com.thworld.auth_service.dto.device.UserDeviceResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.DeviceType;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.UserDeviceRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserDeviceServiceImp implements UserDeviceService {

    private final UserDeviceRepository userDeviceRepository;
    private final UserSessionRepository userSessionRepository;
    private final UserSessionService userSessionService;
    private final Messages messages;

    @Value("${thworld.config.auth.max-devices-per-user:5}")
    private int maxDevicesPerUser = 5;

    @Transactional
    @Override
    public UserDevice registerOrUpdateDevice(User user, DeviceContext context) {
        if (user == null || user.getId() == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_user_id"));
        }

        String clientDeviceId = (context != null && StringUtils.hasText(context.getDeviceId()))
                ? truncate(context.getDeviceId().trim(), 100)
                : "unknown-device";

        Optional<UserDevice> existingOpt = userDeviceRepository.findByUserIdAndDeviceId(user.getId(), clientDeviceId);
        LocalDateTime now = LocalDateTime.now();


        String browser = context != null ? truncate(context.getBrowser(), 100) : "Unknown Browser";
        String os = context != null ? truncate(context.getOs(), 100) : "Unknown OS";
        String ipAddress = context != null ? truncate(context.getIpAddress(), 100) : null;
        String userAgent = context != null ? truncate(context.getUserAgent(), 1000) : null;
        String fingerprint = context != null ? truncate(context.getFingerprint(), 128) : null;

        DeviceType deviceType = (context != null && context.getDeviceType() != null)
                ? context.getDeviceType()
                : DeviceType.UNKNOWN;

        String defaultDeviceName = context != null && StringUtils.hasText(context.getDeviceName())
                ? truncate(context.getDeviceName(), 150)
                : truncate(browser + " on " + os, 150);

        // Nếu thiết bị đã tồn tại theo deviceId thì cập nhật lại thông tin thiết bị
        if (existingOpt.isPresent()) {
            UserDevice device = existingOpt.get();
            if (Boolean.TRUE.equals(device.getIsBlocked())) {
                log.warn("Blocked device {} attempted login for user {}", device.getId(), user.getUsername());
                throw AuthException.of(messages.get("com.thworld.auth_service/error.device_blocked"));
            }

            device.setBrowser(browser);
            device.setOs(os);
            device.setDeviceType(deviceType);
            if (!Boolean.TRUE.equals(device.getIsCustomName())) {
                device.setDeviceName(defaultDeviceName);
            }
            device.setLastIp(ipAddress);
            device.setUserAgent(userAgent);
            device.setFingerprint(fingerprint);
            device.setLastActiveAt(now);

            return userDeviceRepository.save(device);
        }

        // Thu hồi thiết bị cũ nhất không bị block và không phải trusted & xóa
        List<UserDevice> userDevices = userDeviceRepository.findAllByUserIdOrderByLastActiveAtDesc(user.getId());
        if (userDevices.size() >= maxDevicesPerUser) {
            userDevices.stream()
                    .filter(d -> !Boolean.TRUE.equals(d.getIsBlocked()) && !Boolean.TRUE.equals(d.getIsTrusted()))
                    .reduce((d1, d2) -> d2)
                    .ifPresent(oldestDevice -> {
                        userSessionService.revokeAllSessionsByDevice(user.getId(), oldestDevice.getId());
                        userDeviceRepository.delete(oldestDevice);
                    });
        }

        // Đăng ký thiết bị mới
        UserDevice newDevice = UserDevice.builder()
                .user(user)
                .deviceId(clientDeviceId)
                .deviceName(defaultDeviceName)
                .isCustomName(false)
                .deviceType(deviceType)
                .browser(browser)
                .os(os)
                .lastIp(ipAddress)
                .userAgent(userAgent)
                .fingerprint(fingerprint)
                .isTrusted(false)
                .isBlocked(false)
                .firstLoginAt(now)
                .lastActiveAt(now)
                .build();

        return userDeviceRepository.save(newDevice);
    }

    @Transactional
    @Override
    public void validateAndTouchDevice(UserDevice device, DeviceContext context) {
        if (device == null) {
            return;
        }
        if (Boolean.TRUE.equals(device.getIsBlocked())) {
            if (device.getUser() != null && device.getId() != null) {
                userSessionService.revokeAllSessionsByDevice(device.getUser().getId(), device.getId());
            }
            throw AuthException.of(messages.get("com.thworld.auth_service/error.device_blocked"));
        }

        // Ràng buộc thiết bị: từ chối nếu session/refresh token bị sử dụng từ một thiết bị khác
        if (context != null
                && StringUtils.hasText(device.getDeviceId())
                && !"unknown-device".equals(device.getDeviceId())
                && StringUtils.hasText(context.getDeviceId())
                && !Objects.equals(device.getDeviceId(), context.getDeviceId())) {
            log.warn("Device mismatch detected for device {}: expected={}, actual={}",
                    device.getId(), device.getDeviceId(), context.getDeviceId());
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_or_expired_session"));
        }

        device.setLastActiveAt(LocalDateTime.now());
        if (context != null && StringUtils.hasText(context.getIpAddress())) {
            device.setLastIp(truncate(context.getIpAddress(), 100));
        }
        userDeviceRepository.save(device);
    }

    @Transactional(readOnly = true)
    @Override
    public List<UserDeviceResponse> getMyDevices(UUID userId, String currentClientDeviceId) {
        LocalDateTime now = LocalDateTime.now();
        List<UserDevice> devices = userDeviceRepository.findAllByUserIdOrderByLastActiveAtDesc(userId);
        if (devices.isEmpty()) return Collections.emptyList();
        Set<UUID> activeDeviceIds = userSessionRepository.findActiveDeviceIdsByUserId(userId, ActiveStatus.ACTIVE, now);
        return devices.stream()
                .map(device -> toResponse(device, currentClientDeviceId, activeDeviceIds.contains(device.getId())))
                .toList();
    }

    @Transactional
    @Override
    public UserDeviceResponse renameMyDevice(UUID userId, UUID devicePkId, String newName, String currentClientDeviceId) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        device.setDeviceName(truncate(newName.trim(), 150));
        device.setIsCustomName(true);
        UserDevice saved = userDeviceRepository.save(device);
        return toResponse(saved, currentClientDeviceId);
    }

    @Transactional
    @Override
    public UserDeviceResponse updateMyDeviceTrust(UUID userId, UUID devicePkId, boolean isTrusted, String currentClientDeviceId) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        device.setIsTrusted(isTrusted);
        UserDevice saved = userDeviceRepository.save(device);
        return toResponse(saved, currentClientDeviceId);
    }

    @Transactional
    @Override
    public void revokeMyDeviceSessions(UUID userId, UUID devicePkId, String currentClientDeviceId) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        if (StringUtils.hasText(currentClientDeviceId) && Objects.equals(device.getDeviceId(), currentClientDeviceId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_revoke_current_active_device"));
        }
        userSessionService.revokeAllSessionsByDevice(userId, device.getId());
    }

    @Transactional
    @Override
    public int revokeOtherDevicesSessions(UUID userId, String currentClientDeviceId) {
        List<UserDevice> devices = userDeviceRepository.findAllByUserIdOrderByLastActiveAtDesc(userId);
        int revokedCount = 0;
        for (UserDevice device : devices) {
            if (!Objects.equals(device.getDeviceId(), currentClientDeviceId)) {
                revokedCount += userSessionService.revokeAllSessionsByDevice(userId, device.getId());
            }
        }
        return revokedCount;
    }

    @Transactional
    @Override
    public void deleteMyDevice(UUID userId, UUID devicePkId, String currentClientDeviceId) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        if (StringUtils.hasText(currentClientDeviceId) && Objects.equals(device.getDeviceId(), currentClientDeviceId)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_delete_current_active_device"));
        }
        userSessionService.revokeAllSessionsByDevice(userId, device.getId());
        userDeviceRepository.delete(device);
    }

    @Transactional(readOnly = true)
    @Override
    public List<UserDeviceResponse> getUserDevicesForAdmin(
            UUID userId,
            UUID currentAdminUserId,
            String currentClientDeviceId
    ) {
        LocalDateTime now = LocalDateTime.now();
        List<UserDevice> devices = userDeviceRepository.findAllByUserIdOrderByLastActiveAtDesc(userId);
        if (devices.isEmpty()) {
            return Collections.emptyList();
        }
        String effectiveClientDeviceId = Objects.equals(userId, currentAdminUserId) ? currentClientDeviceId : null;
        Set<UUID> activeDeviceIds = userSessionRepository.findActiveDeviceIdsByUserId(userId, ActiveStatus.ACTIVE, now);
        return devices
                .stream()
                .map(device -> toResponse(device, effectiveClientDeviceId, activeDeviceIds.contains(device.getId())))
                .toList();
    }

    @Transactional
    @Override
    public UserDeviceResponse updateDeviceBlockStatus(
            UUID userId,
            UUID devicePkId,
            boolean isBlocked,
            UUID currentAdminUserId,
            String currentClientDeviceId
    ) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        if (isCurrentAdminActiveDevice(userId, currentAdminUserId, currentClientDeviceId, device)) {
            log.warn("Admin {} attempted to modify block status on their own active device {}", currentAdminUserId, devicePkId);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_block_current_active_device"));
        }

        device.setIsBlocked(isBlocked);
        UserDevice saved = userDeviceRepository.save(device);

        if (isBlocked) {
            userSessionService.revokeAllSessionsByDevice(userId, device.getId());
        }

        String effectiveClientDeviceId = Objects.equals(userId, currentAdminUserId) ? currentClientDeviceId : null;
        return toResponse(saved, effectiveClientDeviceId);
    }

    @Transactional
    @Override
    public void revokeUserDeviceSessionsByAdmin(
            UUID userId,
            UUID devicePkId,
            UUID currentAdminUserId,
            String currentClientDeviceId
    ) {
        UserDevice device = getOwnedDeviceOrThrow(userId, devicePkId);
        if (isCurrentAdminActiveDevice(userId, currentAdminUserId, currentClientDeviceId, device)) {
            log.warn("Admin {} attempted to force revoke session on their own active device {}", currentAdminUserId, devicePkId);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.cannot_revoke_current_active_device"));
        }

        userSessionService.revokeAllSessionsByDevice(userId, device.getId());
    }

    private boolean isCurrentAdminActiveDevice(
            UUID targetUserId,
            UUID currentAdminUserId,
            String currentClientDeviceId,
            UserDevice device
    ) {
        return targetUserId != null
                && Objects.equals(targetUserId, currentAdminUserId)
                && StringUtils.hasText(currentClientDeviceId)
                && device != null
                && Objects.equals(device.getDeviceId(), currentClientDeviceId);
    }

    private UserDevice getOwnedDeviceOrThrow(UUID userId, UUID devicePkId) {
        return userDeviceRepository.findByIdAndUserId(devicePkId, userId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.device_not_found")));
    }

    private UserDeviceResponse toResponse(UserDevice device, String currentClientDeviceId) {
        boolean hasActiveSession = userSessionRepository.existsByDeviceIdAndActiveStatusAndExpireAtAfter(
                device.getId(), ActiveStatus.ACTIVE, LocalDateTime.now());
        return toResponse(device, currentClientDeviceId, hasActiveSession);
    }

    private UserDeviceResponse toResponse(UserDevice device, String currentClientDeviceId, boolean hasActiveSession) {
        boolean isCurrentDevice = StringUtils.hasText(currentClientDeviceId)
                && Objects.equals(device.getDeviceId(), currentClientDeviceId);

        return UserDeviceResponse.builder()
                .id(device.getId())
                .userId(device.getUser() != null ? device.getUser().getId() : null)
                .deviceId(device.getDeviceId())
                .deviceName(device.getDeviceName())
                .isCustomName(device.getIsCustomName())
                .deviceType(device.getDeviceType())
                .browser(device.getBrowser())
                .os(device.getOs())
                .lastIp(device.getLastIp())
                .isTrusted(device.getIsTrusted())
                .isBlocked(device.getIsBlocked())
                .firstLoginAt(device.getFirstLoginAt())
                .lastActiveAt(device.getLastActiveAt())
                .isCurrentDevice(isCurrentDevice)
                .hasActiveSession(hasActiveSession)
                .build();
    }

    /** Cắt bớt chuỗi theo độ dài tối đa chỉ định */
    private String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }
}
