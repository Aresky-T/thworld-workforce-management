package com.thworld.auth_service.service.device;

import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.enumerate.DeviceType;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.UserDeviceRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.util.Messages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserDeviceServiceTest {

    @Mock
    private UserDeviceRepository userDeviceRepository;

    @Mock
    private UserSessionRepository userSessionRepository;

    @Mock
    private UserSessionService userSessionService;

    @Mock
    private Messages messages;

    @InjectMocks
    private UserDeviceServiceImp userDeviceService;

    private User user;
    private DeviceContext deviceContext;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(UUID.randomUUID())
                .username("staff01")
                .build();

        deviceContext = DeviceContext.builder()
                .deviceId("device-uuid-1")
                .deviceName("Google Chrome on Linux")
                .deviceType(DeviceType.DESKTOP)
                .browser("Google Chrome")
                .os("Linux")
                .ipAddress("127.0.0.1")
                .userAgent("Mozilla/5.0 Chrome/124.0")
                .fingerprint("fp-hash-123")
                .build();
    }

    @Test
    void registerOrUpdateDevice_FirstLogin_CreatesNewDevice() {
        when(userDeviceRepository.findByUserIdAndDeviceId(user.getId(), "device-uuid-1"))
                .thenReturn(Optional.empty());
        when(userDeviceRepository.save(any(UserDevice.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        UserDevice result = userDeviceService.registerOrUpdateDevice(user, deviceContext);

        assertNotNull(result);
        assertEquals("device-uuid-1", result.getDeviceId());
        assertEquals("Google Chrome on Linux", result.getDeviceName());
        assertEquals(DeviceType.DESKTOP, result.getDeviceType());
        assertFalse(result.getIsBlocked());
        assertFalse(result.getIsTrusted());
        verify(userDeviceRepository, times(1)).save(any(UserDevice.class));
    }

    @Test
    void registerOrUpdateDevice_SecondLoginWithCustomName_PreservesCustomName() {
        UserDevice existing = UserDevice.builder()
                .id(UUID.randomUUID())
                .user(user)
                .deviceId("device-uuid-1")
                .deviceName("Laptop Cá Nhân")
                .isCustomName(true)
                .deviceType(DeviceType.DESKTOP)
                .isBlocked(false)
                .firstLoginAt(LocalDateTime.now().minusDays(5))
                .lastActiveAt(LocalDateTime.now().minusDays(1))
                .build();

        when(userDeviceRepository.findByUserIdAndDeviceId(user.getId(), "device-uuid-1"))
                .thenReturn(Optional.of(existing));
        when(userDeviceRepository.save(any(UserDevice.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        UserDevice result = userDeviceService.registerOrUpdateDevice(user, deviceContext);

        assertEquals("Laptop Cá Nhân", result.getDeviceName());
        assertEquals("127.0.0.1", result.getLastIp());
        verify(userDeviceRepository, times(1)).save(existing);
    }

    @Test
    void registerOrUpdateDevice_BlockedDevice_ThrowsAuthException() {
        UserDevice blockedDevice = UserDevice.builder()
                .id(UUID.randomUUID())
                .user(user)
                .deviceId("device-uuid-1")
                .isBlocked(true)
                .build();

        when(userDeviceRepository.findByUserIdAndDeviceId(user.getId(), "device-uuid-1"))
                .thenReturn(Optional.of(blockedDevice));
        when(messages.get("com.thworld.auth_service/error.device_blocked"))
                .thenReturn("Thiết bị đã bị khóa");

        assertThrows(AuthException.class, () -> userDeviceService.registerOrUpdateDevice(user, deviceContext));
        verify(userDeviceRepository, never()).save(any());
    }

    @Test
    void updateDeviceBlockStatus_WhenBlockedTrue_RevokesAllDeviceSessions() {
        UUID devicePkId = UUID.randomUUID();
        UserDevice device = UserDevice.builder()
                .id(devicePkId)
                .user(user)
                .deviceId("device-uuid-1")
                .isBlocked(false)
                .build();

        when(userDeviceRepository.findByIdAndUserId(devicePkId, user.getId()))
                .thenReturn(Optional.of(device));
        when(userDeviceRepository.save(any(UserDevice.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        var response = userDeviceService.updateDeviceBlockStatus(
                user.getId(), devicePkId, true, UUID.randomUUID(), "admin-device-uuid"
        );

        assertTrue(response.getIsBlocked());
        verify(userSessionService, times(1)).revokeAllSessionsByDevice(user.getId(), devicePkId);
    }

    @Test
    void validateAndTouchDevice_WhenDeviceIdMismatches_ThrowsAuthException() {
        UserDevice boundDevice = UserDevice.builder()
                .id(UUID.randomUUID())
                .user(user)
                .deviceId("original-device-uuid")
                .isBlocked(false)
                .build();

        DeviceContext attackerContext = DeviceContext.builder()
                .deviceId("attacker-device-uuid")
                .ipAddress("203.0.113.99")
                .build();

        when(messages.get("com.thworld.auth_service/error.invalid_or_expired_session"))
                .thenReturn("Phiên đăng nhập không hợp lệ hoặc đã hết hạn");

        assertThrows(AuthException.class,
                () -> userDeviceService.validateAndTouchDevice(boundDevice, attackerContext));
        verify(userDeviceRepository, never()).save(any());
    }
}
