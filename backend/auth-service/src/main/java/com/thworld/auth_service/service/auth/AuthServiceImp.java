package com.thworld.auth_service.service.auth;

import com.thworld.auth_service.constants.ExceptionNotification;
import com.thworld.auth_service.dto.LoginForm;
import com.thworld.auth_service.dto.LoginResponse;
import com.thworld.auth_service.entity.UserSession;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.jwt.JwtUtils;
import com.thworld.auth_service.service.cache.UserCachingService;
import com.thworld.auth_service.service.session.UserSessionService;
import com.thworld.auth_service.service.thymeleaf.ThymeleafService;
import com.thworld.auth_service.service.user.UserGrpcService;
import com.thworld.common_service.proto.user.v1.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.java.Log;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.r2dbc.core.R2dbcEntityTemplate;
import org.springframework.data.relational.core.query.Criteria;
import org.springframework.data.relational.core.query.Query;
import org.springframework.data.relational.core.query.Update;
//import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.reactive.TransactionalOperator;
import reactor.core.publisher.Mono;
import reactor.util.function.Tuple2;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.TimeoutException;

@Service
@RequiredArgsConstructor
public class AuthServiceImp implements AuthService {
    private static final Logger log = LoggerFactory.getLogger(AuthServiceImp.class);
    private static final Duration GRPC_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration TOTAL_TIMEOUT = Duration.ofSeconds(10);

    private final UserGrpcService userGrpcService;
    private final ThymeleafService thymeleafService;
    private final DatabaseClient databaseClient;
    private final UserCachingService authCachingService;
    private final UserSessionService userSessionService;
    private final TransactionalOperator transactionalOperator;
    private final R2dbcEntityTemplate r2dbcEntityTemplate;
    private final PasswordEncoder passwordEncoder;
    private JwtUtils jwtUtils;

//    @Value("${spring.mail.username:}")
//    private String email;

    @Override
    public Mono<LoginResponse> handleSignin(LoginForm form) {
        return validateLoginForm(form)
                .flatMap(this::authenticateUserWithTimeout)
                .flatMap(user -> this.createUserSession(user)
                        .flatMap(session -> createAccessTokenAndCaching(session, user)))
                .doOnSuccess(response -> {
                    log.info("User {} signed in successfully", form.getUsername());
                    // loginAttemptService.loginSucceed(username).subscribe();
                })
                .doOnError(err -> {
                    log.error("Sign in failed for user {}: {}", form.getUsername(), err.getMessage());
                    // Xử lý tăng số lần đăng nhập + 1 => block acc tới lúc nào đó nếu quá số lần cố gắng đăng nhập
                })
                .timeout(TOTAL_TIMEOUT)
//                .retryWhen(Retry.backoff(1, Duration.ofMillis(100))
//                        .filter(throwable -> !(throwable instanceof AuthException)))
                .onErrorResume(this::handleSigninError)
                .as(transactionalOperator::transactional);
    }

    @Override
    public Mono<Boolean> validateAccessToken(String token) {
        return validateAccessTokenAndReturnSession(token)
                .switchIfEmpty(Mono.error(new AuthException("Không tồn tại phiên đăng nhập cho token này!")))
                .flatMap(this::validateUserSessionAndReturn)
                .hasElement();
    }

    /*@Transactional
    @Override
    public Mono<String> handleSignup(SignupForm form) {
        return accountGrpcService.createAccount(form.getUsername(), form.getEmail(), form.getPassword())
                .filter(Boolean.TRUE::equals)
                .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.ACCOUNT_ALREADY_EXISTS)))
                .thenReturn("success");
    }*/

    @Override
    public Mono<Void> handleSignout(String sessionToken) {
        return userSessionService.findSessionBySessionToken(sessionToken)
                .switchIfEmpty(Mono.error(new AuthException("Không tồn tại phiên đăng nhập nào!")))
                .flatMap(session ->
                        userSessionService.revokeSession(session)
                                .then(authCachingService.removeAccessTokenWhiteList(session)))
                .then();
    }

    @Override
    public Mono<String> refreshAccessToken(String sessionToken) {
        return userSessionService.findSessionBySessionToken(sessionToken)
                .switchIfEmpty(Mono.error(new AuthException("Không tồn tại phiên đăng nhập nào!")))
                .flatMap(this::validateUserSessionAndReturn)
                .flatMap(userSession -> userSessionService.refreshAccessToken(userSession)
                        .flatMap(accessToken -> authCachingService.cacheAccessTokenToWhitelist(userSession, accessToken)
                                .thenReturn(accessToken))
                );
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
    public Mono<Void> resetAllUserSessions() {
        Query query = Query.query(Criteria.where("activeStatus").is(ActiveStatus.ACTIVE));
        Update update = Update.update("activeStatus", ActiveStatus.DEACTIVE);
        return r2dbcEntityTemplate.update(query, update, UserSession.class)
                .doOnSuccess(rowsAffected -> log.info("UserSessions rows affected: {}", rowsAffected))
                .flatMap(rowsAffected -> authCachingService.clearAllUserSessions().then())
                .doOnError(throwable -> log.error("Updated user sessions failed: {}", throwable.getMessage()));
    }

    private Mono<LoginResponse> createAccessTokenAndCaching(UserSession userSession, User user) {
        return Mono.justOrEmpty(userSession)
                .switchIfEmpty(Mono.error(new AuthException("[buildLoginResponse] userSession is null!")))
                .zipWith(userSessionService.generateAccessToken(userSession, user))
                .map(this::buildLoginResponse)
                .flatMap(loginResponse -> authCachingService
                        //.cacheAccessTokenToWhitelist(userSession, loginResponse.getAccessToken())
                        .cacheUserSession(userSession, user)
                        .thenReturn(loginResponse));
    }

    private Mono<LoginResponse> createAccessTokenAndCaching(UserSession userSession) {
        return Mono.justOrEmpty(userSession)
                .switchIfEmpty(Mono.error(new AuthException("[buildLoginResponse] userSession is null!")))
                .zipWith(userSessionService.generateAccessToken(userSession))
                .map(this::buildLoginResponse)
                .flatMap(loginResponse -> authCachingService
                        .cacheAccessTokenToWhitelist(userSession, loginResponse.getAccessToken())
                        .thenReturn(loginResponse));
    }

    private LoginResponse buildLoginResponse(Tuple2<UserSession, String> tuple2) {
        return LoginResponse.builder()
                .refreshToken(tuple2.getT1().getSessionToken())
                .expiresAt(tuple2.getT1().getExpireAt())
                .accessToken(tuple2.getT2())
                .build();
    }

    private Mono<UserSession> validateUserSessionAndReturn(UserSession userSession) {
        return Mono.justOrEmpty(userSession)
                .flatMap(session -> {
                    boolean isDeactive = ActiveStatus.DEACTIVE.equals(session.getActiveStatus());
                    boolean isExpired = session.getExpireAt().isBefore(LocalDateTime.now());
                    if (isDeactive || isExpired) {
                        return Mono.error(new AuthException("Phiên đăng nhập đã hết hiệu lực!"));
                    }

                    return Mono.just(userSession);
                });
    }

    private Mono<UserSession> validateAccessTokenAndReturnSession(String accessToken) {
        return Mono.just(jwtUtils.isValidToken(accessToken))
                .flatMap(isValid -> {
                    if (!isValid) return Mono.error(new AuthException(ExceptionNotification.INVALID_TOKEN));

                    return Mono.justOrEmpty(jwtUtils.getClaimsFromToken(accessToken).getId())
                            .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.NON_ID_ACCESS_TOKEN)))
                            .flatMap(userSessionService::findSessionByAccessTokenId);
                });
    }

    private Mono<LoginResponse> handleSigninError(Throwable throwable) {
        if (throwable instanceof AuthException) {
            return Mono.error(throwable);
        }

        if (throwable instanceof TimeoutException) {
            return Mono.error(new AuthException(ExceptionNotification.SIGNIN_TIMEOUT));
        }

        return Mono.error(new AuthException(ExceptionNotification.SIGNIN_FAILED));
    }

    private Mono<UserSession> createUserSession(User user) {
        return userSessionService.createSession(
                UUID.fromString(user.getId()),
                user.getUsername(),
                user.getEmail().getValue(),
                user.getRoles(0)
        );
    }

    private Mono<LoginForm> validateLoginForm(LoginForm form) {
        return Mono.defer(() -> {
            if (form.getUsername() == null || form.getUsername().isBlank()) {
                return Mono.error(new AuthException(ExceptionNotification.USERNAME_REQUIRED));
            }

            if (form.getPassword() == null || form.getPassword().length() < 8) {
                return Mono.error(new AuthException(ExceptionNotification.PASSWORD_TOO_SHORT));
            }

            return Mono.just(form);
        });
    }

    private Mono<User> authenticateUserWithTimeout(LoginForm form) {
        return userGrpcService.getUserByUsername(form.getUsername())
                .timeout(GRPC_TIMEOUT)
                //.onErrorResume(error -> Mono.error(new AuthException(error.getMessage())))
                .switchIfEmpty(Mono.error(new AuthException(ExceptionNotification.INVALID_CREDENTIALS)))
                .flatMap(user -> {
                    if (!passwordEncoder.matches(form.getPassword(), user.getPassword())) {
                        return Mono.error(AuthException.INVALID_PASSWORD);
                    }

                    if (!com.thworld.common_service.proto.enumerate.ActiveStatus.ACTIVE.equals(user.getStatus().getValue())) {
                        return revokeUserSessionAndClearCache(user)
                                .then(Mono.error(AuthException.ACCOUNT_IS_BLOCKED));
                    }

                    if (user.getRolesList().isEmpty()) {
                        return Mono.error(new AuthException("Vai trò không hợp lệ!"));
                    }

                    return Mono.just(user);
                });
    }

    private Mono<Void> revokeUserSessionAndClearCache(User user) {
        return userSessionService.revokeAllSessionsByUser(UUID.fromString(user.getId()))
                .then(authCachingService.clearUserSessionCache(user))
                .then();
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
