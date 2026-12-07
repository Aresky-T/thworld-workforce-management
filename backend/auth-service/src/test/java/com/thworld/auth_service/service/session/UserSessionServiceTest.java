package com.thworld.auth_service.service.session;

import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.DeviceType;
import com.thworld.auth_service.repository.SessionAccessTokenRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.service.cache.UserCachingService;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.util.Messages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserSessionServiceTest {

    @Mock
    private UserSessionRepository userSessionRepository;

    @Mock
    private SessionAccessTokenRepository accessTokenRepository;

    @Mock
    private JwtUtils jwtUtils;

    @Mock
    private Messages messages;

    @Mock
    private UserCachingService userCachingService;

    @InjectMocks
    private UserSessionServiceImp userSessionService;

    private User user;
    private UserDevice deviceA;
    private UserDevice deviceB;
    private DeviceContext contextA;

    @BeforeEach
    void setUp() {
        user = User.builder()
                .id(UUID.randomUUID())
                .username("manager01")
                .build();

        deviceA = UserDevice.builder()
                .id(UUID.randomUUID())
                .user(user)
                .deviceId("device-a")
                .deviceType(DeviceType.DESKTOP)
                .build();

        deviceB = UserDevice.builder()
                .id(UUID.randomUUID())
                .user(user)
                .deviceId("device-b")
                .deviceType(DeviceType.MOBILE)
                .build();

        contextA = DeviceContext.builder()
                .deviceId("device-a")
                .ipAddress("10.0.0.5")
                .userAgent("Chrome/124.0")
                .build();
    }

    @Test
    void createSession_WithDeviceA_OnlyRevokesDeviceASessionsAndKeepsDeviceBActive() {
        UserSession oldSessionA = UserSession.builder()
                .id(UUID.randomUUID())
                .user(user)
                .device(deviceA)
                .activeStatus(ActiveStatus.ACTIVE)
                .build();

        UserSession activeSessionB = UserSession.builder()
                .id(UUID.randomUUID())
                .user(user)
                .device(deviceB)
                .activeStatus(ActiveStatus.ACTIVE)
                .build();

        when(userSessionRepository.findAllByUserIdAndDeviceIdAndActiveStatus(
                user.getId(), deviceA.getId(), ActiveStatus.ACTIVE
        )).thenReturn(List.of(oldSessionA));

        when(accessTokenRepository.findAllBySessionIdAndIsRevoked(oldSessionA.getId(), false))
                .thenReturn(Collections.emptyList());

        when(userSessionRepository.save(any(UserSession.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        UserSession newSessionA = userSessionService.createSession(user, deviceA, contextA);

        // Phiên cũ của thiết bị A bị thu hồi
        assertEquals(ActiveStatus.DEACTIVE, oldSessionA.getActiveStatus());
        // Phiên của thiết bị B hoàn toàn không bị động chạm
        assertEquals(ActiveStatus.ACTIVE, activeSessionB.getActiveStatus());
        // Phiên mới của thiết bị A được gắn đúng device và IP/UA
        assertEquals(ActiveStatus.ACTIVE, newSessionA.getActiveStatus());
        assertEquals(deviceA, newSessionA.getDevice());
        assertEquals("10.0.0.5", newSessionA.getIpAddress());
        assertEquals("Chrome/124.0", newSessionA.getUserAgent());
    }
}
