package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;
import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.entity.UserGroupMapping;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.AuthAction;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.PasswordResetTokenRepository;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.security.DeviceContextParser;
import com.thworld.auth_service.service.cache.UserCachingService;
import com.thworld.auth_service.service.device.UserDeviceService;
import com.thworld.auth_service.service.mail.AuthMailService;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.util.Messages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceSecurityTest {

    @Mock
    private UserService userService;
    @Mock
    private UserCachingService userCachingService;
    @Mock
    private UserSessionService userSessionService;
    @Mock
    private UserDeviceService userDeviceService;
    @Mock
    private DeviceContextParser deviceContextParser;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private Messages messages;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private AuthMailService authMailService;
    @Mock
    private JwtUtils jwtUtils;

    @InjectMocks
    private AuthServiceImp authService;

    private User activeUser;

    @BeforeEach
    void setUp() {
        Group role = Group.builder()
                .id(UUID.randomUUID())
                .code("STAFF")
                .name("Staff")
                .status(ActiveStatus.ACTIVE)
                .build();

        UserGroupMapping mapping = UserGroupMapping.builder()
                .group(role)
                .build();

        activeUser = User.builder()
                .id(UUID.randomUUID())
                .username("staff01")
                .email("staff01@example.com")
                .password("$2a$10$encodedExistingHash")
                .mustChangePassword(false)
                .failedLoginAttempts(0)
                .status(ActiveStatus.ACTIVE)
                .userGroupMappings(List.of(mapping))
                .build();
    }

    @Test
    void handleFirstLoginChangePassword_WithInvalidOrMissingToken_ThrowsAccessDenied() {
        when(userCachingService.getFirstLoginUsername("forged-token")).thenReturn(null);
        when(messages.get("com.thworld.auth_service/error.access_denied")).thenReturn("Truy cập bị từ chối.");

        assertThrows(AuthException.class, () ->
                authService.handleFirstLoginChangePassword("forged-token", "superadmin", "NewPass@123", "NewPass@123")
        );

        verify(userService, never()).save(any());
    }

    @Test
    void handleFirstLoginChangePassword_WhenMustChangePasswordIsFalse_ThrowsAccessDenied() {
        when(userCachingService.getFirstLoginUsername("valid-token")).thenReturn("staff01");
        when(userService.getUserByUsername("staff01")).thenReturn(activeUser);
        when(messages.get("com.thworld.auth_service/error.access_denied")).thenReturn("Truy cập bị từ chối.");

        assertThrows(AuthException.class, () ->
                authService.handleFirstLoginChangePassword("valid-token", "staff01", "NewPass@123", "NewPass@123")
        );

        verify(userService, never()).save(any());
    }

    @Test
    void handleSignin_WhenMustChangePasswordTrue_IssuesOneTimeFirstLoginToken() {
        activeUser.setMustChangePassword(true);
        LoginForm form = new LoginForm();
        form.setUsername("staff01");
        form.setPassword("TempPass@123");

        when(userService.getUserByUsername("staff01")).thenReturn(activeUser);
        when(passwordEncoder.matches("TempPass@123", activeUser.getPassword())).thenReturn(true);
        when(deviceContextParser.resolveCurrentContext()).thenReturn(DeviceContext.builder().deviceId("dev-1").build());
        when(userDeviceService.registerOrUpdateDevice(eq(activeUser), any())).thenReturn(UserDevice.builder().id(UUID.randomUUID()).build());

        LoginResponse response = authService.handleSignin(form);

        assertEquals(AuthAction.CHANGE_PASSWORD, response.getNextAction());
        assertNotNull(response.getFirstLoginToken());
        verify(userCachingService, times(1))
                .cacheFirstLoginToken(eq(response.getFirstLoginToken()), eq("staff01"), eq(Duration.ofMinutes(5)));
    }

    @Test
    void handleSignin_NonExistentUserAndWrongPassword_ReturnSameGenericErrorAndRunBcrypt() {
        LoginForm unknownForm = new LoginForm();
        unknownForm.setUsername("nonexistent");
        unknownForm.setPassword("WrongPass@123");

        LoginForm wrongPassForm = new LoginForm();
        wrongPassForm.setUsername("staff01");
        wrongPassForm.setPassword("WrongPass@123");

        when(userService.getUserByUsername("nonexistent")).thenReturn(null);
        when(userService.getUserByUsername("staff01")).thenReturn(activeUser);
        when(passwordEncoder.matches(eq("WrongPass@123"), anyString())).thenReturn(false);
        when(messages.get("com.thworld.auth_service/error.invalid_credentials"))
                .thenReturn("Tài khoản hoặc mật khẩu không hợp lệ.");

        AuthException exUnknown = assertThrows(AuthException.class, () -> authService.handleSignin(unknownForm));
        AuthException exWrongPass = assertThrows(AuthException.class, () -> authService.handleSignin(wrongPassForm));

        assertEquals(exUnknown.getMessage(), exWrongPass.getMessage());
        verify(passwordEncoder, times(2)).matches(eq("WrongPass@123"), anyString());
        verify(userService, times(1))
                .recordFailedLoginAttempt(eq(activeUser.getId()), any(), any(), eq(10), any());
    }

    @Test
    void handleChangePassword_Authenticated_RevokesAllSessionsAndClearsCache() {
        when(userService.getUserByUsername("staff01")).thenReturn(activeUser);
        when(passwordEncoder.matches("OldPass@123", activeUser.getPassword())).thenReturn(true);
        when(passwordEncoder.matches("NewPass@456", activeUser.getPassword())).thenReturn(false);
        when(passwordEncoder.encode("NewPass@456")).thenReturn("$2a$10$newEncodedHash");
        when(userService.save(activeUser)).thenReturn(activeUser);

        authService.handleChangePassword("staff01", "OldPass@123", "NewPass@456", "NewPass@456");

        verify(userSessionService, times(1)).revokeAllSessionsByUser(activeUser.getId());
        verify(userCachingService, times(1)).clearUserSessionCache(activeUser);
    }

    @Test
    void refreshAccessToken_RotatesRefreshTokenAndReturnsNewAccessToken() {
        UserSession session = UserSession.builder()
                .id(UUID.randomUUID())
                .user(activeUser)
                .sessionToken("old-refresh-token")
                .activeStatus(ActiveStatus.ACTIVE)
                .expireAt(LocalDateTime.now().plusHours(12))
                .build();

        when(userSessionService.findSessionBySessionToken("old-refresh-token")).thenReturn(session);
        when(userSessionService.refreshAccessToken(session)).thenAnswer(inv -> {
            session.setSessionToken("rotated-refresh-token");
            return "new-jwt-access-token";
        });

        LoginResponse response = authService.refreshAccessToken("old-refresh-token");

        assertEquals("new-jwt-access-token", response.getAccessToken());
        assertEquals("rotated-refresh-token", response.getRefreshToken());
        assertEquals(session.getExpireAt(), response.getExpiresAt());
    }
}
