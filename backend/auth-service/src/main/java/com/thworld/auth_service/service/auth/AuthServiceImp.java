package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.service.cache.UserCachingService;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.service.user.UserService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
//import org.springframework.mail.javamail.MimeMessageHelper;
// import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.util.concurrent.TimeoutException;

@Service
@RequiredArgsConstructor
public class AuthServiceImp implements AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthServiceImp.class);

    private final UserService userService;
    // private final ThymeleafService thymeleafService;
    private final UserCachingService userCachingService;
    private final UserSessionService userSessionService;
    // private final RedisTemplate<Object, Object> redisTemplate;
    private final PasswordEncoder passwordEncoder;
    private JwtUtils jwtUtils;

    @Override
    @Transactional
    public LoginResponse handleSignin(LoginForm form) {
        try {
            validateLoginForm(form);
            User user = authenticateUser(form);
            UserSession session = createUserSession(user);
            LoginResponse response = createAccessTokenAndCaching(session, user);
            log.info("User {} signed in successfully", form.getUsername());
            return response;
        } catch (AuthException e) {
            log.error("Sign in failed for user {}: {}", form.getUsername(), e.getMessage());
            throw e;
        } catch (Exception e) {
            log.error("Sign in failed for user {}: {}", form.getUsername(), e.getMessage());
            throw new AuthException(ExceptionNotification.SIGNIN_FAILED);
        }
    }

    @Override
    public Boolean validateAccessToken(String token) {
        UserSession session = validateAccessTokenAndReturnSession(token);
        validateUserSession(session);
        return true;
    }

    @Override
    public void handleSignout(String sessionToken) {
        UserSession session = userSessionService.findSessionBySessionToken(sessionToken);
        if (session == null) {
            throw new AuthException("Không tồn tại phiên đăng nhập nào!");
        }
        userSessionService.revokeSession(session);
        userCachingService.removeAccessTokenWhiteList(session);
    }

    @Override
    public String refreshAccessToken(String sessionToken) {
        UserSession userSession = userSessionService.findSessionBySessionToken(sessionToken);
        if (userSession == null) {
            throw new AuthException("Không tồn tại phiên đăng nhập nào!");
        }
        validateUserSession(userSession);
        String accessToken = userSessionService.refreshAccessToken(userSession);
        userCachingService.cacheAccessTokenToWhitelist(userSession, accessToken);
        return accessToken;
    }

    /*@Override
    public Mono<String> handleForgotPassword(String email) {
        return accountGrpcService.checkAccountByEmail(email)
                .filter(Boolean.TRUE::equals)
                .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.ACCOUNT_NOT_EXISTS)))
                .then(accountGrpcService.resetPassword(email))
                .flatMap(newPassword -> {
                    SimpleDateFormat dateFormat = new SimpleDateFormat("HH:mm:ss dd/MM/yyyy");
                    String now = dateFormat.format(new Date(System.currentTimeMillis()));

                    // Add variable to context thymeleaf
                    Map<String, Object> variables = new HashMap<>();
                    variables.put("requiredResetPasswordTime", now);
                    variables.put("newPasswordRandom", newPassword);
                    // Send email
                    final String FORGOT_PASSWORD_TEMPLATE_FILE_NAME = "forgot-password-template";
                    String template = thymeleafService.createContent(FORGOT_PASSWORD_TEMPLATE_FILE_NAME, variables);

                    return sendMailWithHtmlTemplate(
                            email,
                            "BK TRAVEL - Yêu cầu đặt lại mật khẩu",
                            template)
                            .thenReturn("success");
                });
    }*/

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

    private LoginResponse createAccessTokenAndCaching(UserSession userSession, User user) {
        if (userSession == null) {
            throw new AuthException("[buildLoginResponse] userSession is null!");
        }
        String accessToken = userSessionService.generateAccessToken(userSession, user);
        userCachingService.cacheUserSession(userSession, user);
        return buildLoginResponse(userSession, accessToken);
    }

    @SuppressWarnings({"unused"})
    private LoginResponse createAccessTokenAndCaching(UserSession userSession) {
        if (userSession == null) {
            throw new AuthException("[buildLoginResponse] userSession is null!");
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
            throw new AuthException("Phiên đăng nhập đã hết hiệu lực!");
        }
    }

    private UserSession validateAccessTokenAndReturnSession(String accessToken) {
        if (!jwtUtils.isValidToken(accessToken)) {
            throw new AuthException(ExceptionNotification.INVALID_TOKEN);
        }

        String tokenId = jwtUtils.getClaimsFromToken(accessToken).getId();
        if (tokenId == null) {
            throw new AuthException(ExceptionNotification.NON_ID_ACCESS_TOKEN);
        }

        UserSession session = userSessionService.findSessionByAccessTokenId(tokenId);
        if (session == null) {
            throw new AuthException(ExceptionNotification.INVALID_SESSION_ID);
        }

        return session;
    }

    @SuppressWarnings({"unused"})
    private Mono<LoginResponse> handleSigninError(Throwable throwable) {
        if (throwable instanceof AuthException) {
            return Mono.error(throwable);
        }

        if (throwable instanceof TimeoutException) {
            return Mono.error(new AuthException(ExceptionNotification.SIGNIN_TIMEOUT));
        }

        return Mono.error(new AuthException(ExceptionNotification.SIGNIN_FAILED));
    }

    private UserSession createUserSession(User user) {
        return userSessionService.createSession(user);
    }

    private void validateLoginForm(LoginForm form) {
        if (form.getUsername() == null || form.getUsername().isBlank()) {
            throw new AuthException(ExceptionNotification.USERNAME_REQUIRED);
        }
        if (form.getPassword() == null || form.getPassword().length() < 8) {
            throw new AuthException(ExceptionNotification.PASSWORD_TOO_SHORT);
        }
    }

    private User authenticateUser(LoginForm form) {
        User user = userService.getUserByUsername(form.getUsername());
        if (user == null) {
            throw new AuthException(ExceptionNotification.INVALID_CREDENTIALS);
        }

        if (!passwordEncoder.matches(form.getPassword(), user.getPassword())) {
            throw AuthException.INVALID_PASSWORD;
        }

        if (!ActiveStatus.ACTIVE.equals(user.getStatus())) {
            revokeUserSessionAndClearCache(user);
            throw AuthException.ACCOUNT_IS_BLOCKED;
        }

        if (user.getGroups().isEmpty()) {
            throw new AuthException("Vai trò không hợp lệ!");
        }

        return user;
    }

    private void revokeUserSessionAndClearCache(User user) {
        userSessionService.revokeAllSessionsByUser(user.getId());
        userCachingService.clearUserSessionCache(user);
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
