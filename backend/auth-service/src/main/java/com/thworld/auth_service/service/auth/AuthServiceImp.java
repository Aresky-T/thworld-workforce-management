package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;
import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.entity.PasswordResetToken;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.AuthAction;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.PasswordResetTokenRepository;
import com.thworld.auth_service.security.DeviceContext;
import com.thworld.auth_service.security.DeviceContextParser;
import com.thworld.auth_service.service.device.UserDeviceService;
import com.thworld.auth_service.service.mail.AuthMailService;
import com.thworld.auth_service.util.DateUtils;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.service.cache.UserCachingService;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
//import org.springframework.mail.javamail.MimeMessageHelper;
// import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeoutException;

@Service
@RequiredArgsConstructor
public class AuthServiceImp implements AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthServiceImp.class);
    private static final String DUMMY_BCRYPT_HASH = "$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1.8l53F6R7m/i2E4R4K/a7T9G5.";
    private static final Duration FIRST_LOGIN_TOKEN_TTL = Duration.ofMinutes(5);
    private static final int MAX_FAILED_LOGIN_ATTEMPTS = 10;
    private static final long LOCKOUT_DURATION_MINUTES = 30L;

    private final UserService userService;
    private final UserCachingService userCachingService;
    private final UserSessionService userSessionService;
    private final UserDeviceService userDeviceService;
    private final DeviceContextParser deviceContextParser;
    private final PasswordEncoder passwordEncoder;
    private final Messages messages;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AuthMailService authMailService;
    private final JwtUtils jwtUtils;

    @Value("${thworld.front-end.redirect-url}")
    private String frontendUrl;

    @Override
    public LoginResponse handleSignin(LoginForm form) {
        try {
            if (form.getUsername() == null || form.getUsername().isBlank()) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.required_username"));
            }
            if (form.getPassword() == null) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.required_password"));
            }
            if (form.getPassword().length() < 8 || form.getPassword().length() > 72) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_credentials"));
            }

            User user = authenticateUser(form);
            resetFailedAttempts(user);
            DeviceContext deviceContext = deviceContextParser.resolveCurrentContext();
            UserDevice device = userDeviceService.registerOrUpdateDevice(user, deviceContext);
            LoginResponse response;
            if (Boolean.TRUE.equals(user.getMustChangePassword())) {
                String firstLoginToken = GeneralResources.generateRefreshToken();
                userCachingService.cacheFirstLoginToken(firstLoginToken, user.getUsername(), FIRST_LOGIN_TOKEN_TTL);
                response = LoginResponse.builder()
                        .nextAction(AuthAction.CHANGE_PASSWORD)
                        .roles(Collections.emptyList())
                        .username(user.getUsername())
                        .firstLoginToken(firstLoginToken)
                        .build();
            } else {
                UserSession session = userSessionService.createSession(user, device, deviceContext);
                response = buildLoginResponse(session, user);
            }
            log.info("User {} signed in successfully", form.getUsername());
            return response;
        } catch (AuthException e) {
            log.warn("Auth error for user {}: {}", form.getUsername(), e.getMessage());
            throw e;
        } catch (Exception e) {
            log.error("Lỗi đăng nhập không mong muốn: {}", e.getMessage());
            throw AuthException.of(messages.get("com.thworld.auth_service/error.unexpected_login_error", e.getMessage()));
        }
    }

    @Override
    public Boolean validateAccessToken(String token) {
        UserSession session = validateAccessTokenAndReturnSession(token);
        validateUserSession(session);
        return true;
    }

    @Transactional
    @Override
    public LoginResponse handleFirstLoginChangePassword(String firstLoginToken, String username, String newPassword, String confirmPassword) {
        String cachedUsername = userCachingService.getFirstLoginUsername(firstLoginToken);
        if (cachedUsername == null || !cachedUsername.equals(username)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.access_denied"));
        }

        User user = userService.getUserByUsername(username);
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.change_password_failed_user_not_found"));
        }

        if (!Boolean.TRUE.equals(user.getMustChangePassword())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.access_denied"));
        }

        if (!newPassword.equals(confirmPassword)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.confirm_pass_does_not_match_new_pass"));
        }

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.password_same_as_old"));
        }

        User savedUser = handleUpdateUserPassword(user, newPassword);
        userCachingService.deleteFirstLoginToken(firstLoginToken);
        DeviceContext deviceContext = deviceContextParser.resolveCurrentContext();
        UserDevice device = userDeviceService.registerOrUpdateDevice(savedUser, deviceContext);
        UserSession session = userSessionService.createSession(savedUser, device, deviceContext);
        return buildLoginResponse(session, savedUser);
    }

    @Transactional
    @Override
    public void handleChangePassword(String username, String currentPassword, String newPassword, String confirmPassword) {
        User user = userService.getUserByUsername(username);
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.change_password_failed_user_not_found"));
        }

        if (!newPassword.equals(confirmPassword)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.confirm_pass_does_not_match_new_pass"));
        }

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_password"));
        }

        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.password_same_as_old"));
        }

        handleUpdateUserPassword(user, newPassword);
        revokeUserSessionAndClearCache(user);
    }

    @Override
    public void handleSignout(String sessionToken) {
        UserSession session = userSessionService.findSessionBySessionToken(sessionToken);
        if (session == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_not_found"));
        }
        userSessionService.revokeSession(session);
        userCachingService.removeAccessTokenWhiteList(session);
    }

    @Transactional
    @Override
    public LoginResponse refreshAccessToken(String sessionToken) {
        UserSession userSession = userSessionService.findSessionBySessionToken(sessionToken);
        if (userSession == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_not_found"));
        }
        validateUserSession(userSession);
        if (userSession.getDevice() != null) {
            userDeviceService.validateAndTouchDevice(userSession.getDevice(), deviceContextParser.resolveCurrentContext());
        }
        String accessToken = userSessionService.refreshAccessToken(userSession);
        userCachingService.cacheAccessTokenToWhitelist(userSession, accessToken);
        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(userSession.getSessionToken())
                .expiresAt(userSession.getExpireAt())
                .build();
    }

    @Override
    public LoginResponse handleSelectRole(String sessionToken, String role) {
        UserSession session = userSessionService.findSessionBySessionToken(sessionToken);
        if (session == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_not_found"));
        }
        validateUserSession(session);
        if (session.getDevice() != null) {
            userDeviceService.validateAndTouchDevice(session.getDevice(), deviceContextParser.resolveCurrentContext());
        }

        User user = session.getUser();
        List<String> userRoles = getActiveGroups(user).stream().map(Group::getCode).toList();

        if (!userRoles.contains(role)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_role"));
        }

        // Set role cho session và cấp access token
        session.setRole(role);
        userSessionService.save(session);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            userCachingService.cacheUserSession(session, user);
                        }
                    }
            );
        } else {
            userCachingService.cacheUserSession(session, user);
        }

        String accessToken = userSessionService.generateAccessToken(session, user);

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(session.getSessionToken())
                .expiresAt(session.getExpireAt())
                .roles(Collections.emptyList())
                .username(user.getUsername())
                .activeRole(role)
                .build();
    }

    @Override
    public LoginResponse checkSession(String sessionToken) {
        UserSession session = userSessionService.findSessionBySessionToken(sessionToken);
        if (session == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_not_found"));
        }
        validateUserSession(session);
        if (session.getDevice() != null) {
            userDeviceService.validateAndTouchDevice(session.getDevice(), deviceContextParser.resolveCurrentContext());
        }
        session.setLastUsedAt(LocalDateTime.now());
        userSessionService.save(session);

        User user = session.getUser();

        // Trả về SELECT_ROLE nếu role trong session chưa được chọn
        if (session.getRole() == null) {
            List<Group> groups = getActiveGroups(user);
            if (groups.isEmpty()) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.empty_user_roles"));
            }

            List<LoginResponse.RoleInfo> userRoles = groups.stream()
                    .map(g -> new LoginResponse.RoleInfo(g.getCode(), g.getName()))
                    .toList();

            return LoginResponse.builder()
                    .nextAction(AuthAction.SELECT_ROLE)
                    .roles(userRoles)
                    .username(user.getUsername())
                    .refreshToken(session.getSessionToken())
                    .expiresAt(session.getExpireAt())
                    .build();
        }

        // Đã chọn role -> cấp access token mới
        String accessToken = userSessionService.generateAccessToken(session, user);
        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(session.getSessionToken())
                .expiresAt(session.getExpireAt())
                .roles(Collections.emptyList())
                .username(user.getUsername())
                .activeRole(session.getRole())
                .build();
    }


    @Override
    @Transactional
    public void handleForgotPassword(String email) {
        User user = userService.getUserByEmail(email);
        if (user == null) {
            // Do not throw error to prevent email enumeration, just log
            log.info("Forgot password requested for non-existent email: {}", email);
            return;
        }

        // Delete old tokens for this user
        passwordResetTokenRepository.deleteByUser(user);

        // Generate new token
        String token = UUID.randomUUID().toString();
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(token)
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build();
        
        passwordResetTokenRepository.save(resetToken);

        // Send email
        String recipientEmail = user.getEmail();
        String fullName = user.getFullName();
        String resetLink = frontendUrl + "/reset-password?token=" + token;

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    authMailService.sendForgotPasswordEmail(recipientEmail, fullName, resetLink);
                }
            });
        } else {
            authMailService.sendForgotPasswordEmail(recipientEmail, fullName, resetLink);
        }
    }

    @Override
    @Transactional
    public void handleResetPassword(String token, String newPassword, String confirmPassword) {
        if (!newPassword.equals(confirmPassword)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.confirm_pass_does_not_match_new_pass"));
        }

        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.invalid_reset_password_token")));

        if (resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            passwordResetTokenRepository.delete(resetToken);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.expired_reset_password_token"));
        }

        User user = resetToken.getUser();
        handleUpdateUserPassword(user, newPassword);

        // Delete token after successful reset
        passwordResetTokenRepository.delete(resetToken);
        
        // Revoke all sessions so the user has to login again
        revokeUserSessionAndClearCache(user);
    }

    @Override
    @Transactional
    public void resetAllUserSessions() {
        try {
            int rowsAffected = userSessionService.revokeAllActiveSessions();
            log.info("UserSessions rows affected: {}", rowsAffected);
            userCachingService.clearAllUserSessions();
        } catch (Exception e) {
            log.error("Updated user sessions failed: {}", e.getMessage());
            throw e;
        }
    }

    protected LoginResponse buildLoginResponse(UserSession userSession, User user) {
        if (userSession == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_not_found"));
        }
        LoginResponse.LoginResponseBuilder loginResponseBuilder = LoginResponse.builder()
                .refreshToken(userSession.getSessionToken())
                .expiresAt(userSession.getExpireAt())
                .username(user.getUsername());

        List<Group> groups = getActiveGroups(user);

        if (groups.size() > 1) {
            List<LoginResponse.RoleInfo> userRoles = groups.stream()
                    .map(g -> new LoginResponse.RoleInfo(g.getCode(), g.getName()))
                    .toList();
            return loginResponseBuilder
                    .nextAction(AuthAction.SELECT_ROLE)
                    .accessToken(null)
                    .roles(userRoles)
                    .build();
        }

        // Single role → cấp access token luôn
        String singleRole = groups.getFirst().getCode();
        userSession.setRole(singleRole);
        userSessionService.save(userSession);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            userCachingService.cacheUserSession(userSession, user);
                        }
                    }
            );
        } else {
            userCachingService.cacheUserSession(userSession, user);
        }

        return loginResponseBuilder
                .accessToken(userSessionService.generateAccessToken(userSession, user))
                .roles(Collections.emptyList())
                .activeRole(singleRole)
                .build();
    }

    private User handleUpdateUserPassword(User user, String newPassword) {
        LocalDateTime now = LocalDateTime.now();
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setPasswordExpiresAt(now.plusMonths(3));
        user.setPasswordChangedBy(user.getUsername());
        user.setPasswordChangedAt(now);

        if (user.getMustChangePassword()) {
            user.setMustChangePassword(false);
        }

        return userService.save(user);
    }

    @SuppressWarnings({"unused"})
    private LoginResponse createAccessTokenAndCaching(UserSession userSession) {
        if (userSession == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_session_null"));
        }
        String accessToken = userSessionService.generateAccessToken(userSession);
        userCachingService.cacheAccessTokenToWhitelist(userSession, accessToken);
        return buildLoginResponse(userSession, accessToken);
    }

    private LoginResponse buildLoginResponse(UserSession session, String accessToken) {
        return LoginResponse.builder()
                .refreshToken(session.getSessionToken())
                .expiresAt(session.getExpireAt())
                .accessToken(accessToken)
                .build();
    }

    private void validateUserSession(UserSession userSession) {
        boolean isDeactive = ActiveStatus.DEACTIVE.equals(userSession.getActiveStatus());
        boolean isExpired = userSession.getExpireAt().isBefore(LocalDateTime.now());
        if (isDeactive || isExpired) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.session_expired"));
        }
    }

    private UserSession validateAccessTokenAndReturnSession(String accessToken) {
        if (!jwtUtils.isValidToken(accessToken)) {
            throw AuthException.of(ExceptionNotification.INVALID_TOKEN);
        }

        String tokenId = jwtUtils.getClaimsFromToken(accessToken).getId();
        if (tokenId == null) {
            throw AuthException.of(ExceptionNotification.NON_ID_ACCESS_TOKEN);
        }

        UserSession session = userSessionService.findSessionByAccessTokenId(tokenId);
        if (session == null) {
            throw AuthException.of(ExceptionNotification.INVALID_SESSION_ID);
        }

        return session;
    }

    @SuppressWarnings({"unused"})
    private Mono<LoginResponse> handleSigninError(Throwable throwable) {
        if (throwable instanceof AuthException) {
            return Mono.error(throwable);
        }

        if (throwable instanceof TimeoutException) {
            return Mono.error(AuthException.of(ExceptionNotification.SIGNIN_TIMEOUT));
        }

        return Mono.error(AuthException.of(ExceptionNotification.SIGNIN_FAILED));
    }

    private User authenticateUser(LoginForm form) {
        User user = userService.getUserByUsername(form.getUsername());
        if (user == null) {
            // Thực hiện so khớp BCrypt giả để cân bằng thời gian phản hồi, chống Timing Attack / User Enumeration
            passwordEncoder.matches(form.getPassword(), DUMMY_BCRYPT_HASH);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_credentials"));
        }

        LocalDateTime now = LocalDateTime.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            String formattedTime = user.getLockedUntil().toLocalDate().isEqual(now.toLocalDate())
                    ? DateUtils.formatTime(user.getLockedUntil())
                    : user.getLockedUntil().format(DateTimeFormatter.ofPattern(DateUtils.HH_MM_DDMMYYY));
            throw AuthException.of(messages.get("com.thworld.auth_service/error.account_locked", formattedTime));
        }

        if (!passwordEncoder.matches(form.getPassword(), user.getPassword())) {
            LocalDateTime resetThreshold = now.minusMinutes(LOCKOUT_DURATION_MINUTES);
            int expectedAttempts = (user.getLastFailedLoginAt() == null || user.getLastFailedLoginAt().isBefore(resetThreshold))
                    ? 1
                    : user.getFailedLoginAttempts() + 1;

            userService.recordFailedLoginAttempt(
                    user.getId(),
                    now,
                    resetThreshold,
                    MAX_FAILED_LOGIN_ATTEMPTS,
                    now.plusMinutes(LOCKOUT_DURATION_MINUTES)
            );

            if (expectedAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.locked_30_minutes"));
            }

            // Trả về cùng thông báo chung như khi username không tồn tại để chống User Enumeration
            throw AuthException.of(messages.get("com.thworld.auth_service/error.invalid_credentials"));
        }

        if (!ActiveStatus.ACTIVE.equals(user.getStatus())) {
            revokeUserSessionAndClearCache(user);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.account_locked_permanent"));
        }

        if (!hasActiveGroups(user)) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.empty_user_roles"));
        }

        // Hết thời gian khóa — tự động clear
        if (user.getLockedUntil() != null && user.getLockedUntil().isBefore(now)) {
            user.setLockedUntil(null);
            user.setFailedLoginAttempts(0);
            return userService.save(user);
        }

        return user;
    }

    protected void resetFailedAttempts(User user) {
        if (user.getFailedLoginAttempts() > 0 || user.getLockedUntil() != null) {
            user.setFailedLoginAttempts(0);
            user.setLastFailedLoginAt(null);
            user.setLockedUntil(null);
            userService.save(user);
        }
    }

    private void revokeUserSessionAndClearCache(User user) {
        userSessionService.revokeAllSessionsByUser(user.getId());
        userCachingService.clearUserSessionCache(user);
    }

    private List<Group> getActiveGroups(User user) {
        return user.getGroups().stream()
                .filter(g -> ActiveStatus.ACTIVE.equals(g.getStatus()))
                .toList();
    }

    private boolean hasActiveGroups(User user) {
        return user.getGroups().stream().anyMatch(g -> ActiveStatus.ACTIVE.equals(g.getStatus()));
    }

    /*private Mono<Void> sendMailWithHtmlTemplate(String recipient, String subject, String body) {
        return Mono.fromRunnable(() -> {
            try {
                MimeMessage message = javaMailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message,
                        MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, "UTF-8");
                helper.setTo(recipient);
                helper.setFrom(email, "Bk Travel");
                helper.setSubject(subject);
                helper.setText(body, true);
                javaMailSender.send(message);
            } catch (MessagingException | UnsupportedEncodingException ex) {
                ex.printStackTrace(System.err);
            }
        });
    }*/
}
