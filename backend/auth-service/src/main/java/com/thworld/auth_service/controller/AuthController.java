package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.*;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.service.auth.AuthService;
import com.thworld.auth_service.util.GeneralResources;
import com.thworld.auth_service.util.Messages;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.server.Cookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;
    private final Messages messages;
    // private final JwtUtils jwtUtils;

    @Value("${spring.profiles.active}")
    private String profile;

    @GetMapping("/validate-token")
    public ResponseEntity<ApiResponse<?>> validateAccessToken(@RequestHeader("Authorization") String authHeader) {
        String token = GeneralResources.getTokenFromAuthorizationHeader(authHeader);
        boolean isValid = authService.validateAccessToken(token);
        return ResponseEntity.ok(ApiResponse.data(isValid));
    }

    @PostMapping("/signin")
    public ResponseEntity<ApiResponse<LoginResponse>> login(HttpServletRequest request, @Valid @RequestBody LoginForm form) {
        //log.info("IP: {}", request.getRemoteAddr());
        LoginResponse loginResponse = authService.handleSignin(form);
        return buildLoginResponseWithCookie(loginResponse);
    }

    @PostMapping("/change-password/first-login")
    public ResponseEntity<ApiResponse<LoginResponse>> changePassword(
            @CookieValue(value = "firstLoginToken", required = false) String firstLoginToken,
            @Valid @RequestBody FirstChangePasswordForm form
    ) {
        if (firstLoginToken == null || firstLoginToken.isBlank()) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.access_denied"));
        }
        LoginResponse loginResponse = authService.handleFirstLoginChangePassword(
                firstLoginToken, form.getUsername(), form.getNewPassword(), form.getConfirmPassword());

        ResponseEntity.BodyBuilder responseBuilder = ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, buildFirstLoginCookie(null, 0).toString());

        if (loginResponse.getRefreshToken() != null) {
            long timeout = Math.max(0, ChronoUnit.SECONDS.between(LocalDateTime.now(), loginResponse.getExpiresAt()));
            responseBuilder.header(HttpHeaders.SET_COOKIE, buildRefreshCookie(loginResponse.getRefreshToken(), timeout).toString());
        }

        return responseBuilder.body(ApiResponse.data(loginResponse));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            Authentication authentication,
            @Valid @RequestBody UpdatePasswordForm form
    ) {
        authService.handleChangePassword(
                authentication.getName(),
                form.getCurrentPassword(),
                form.getNewPassword(),
                form.getConfirmPassword()
        );
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(null, 0).toString())
                .build();
    }

    @PostMapping("/select-role")
    public ResponseEntity<ApiResponse<LoginResponse>> selectRole(
            @CookieValue(value = "refreshToken", required = false) String refreshToken,
            @Valid @RequestBody SelectRoleForm form) {
        if (refreshToken == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.missing_refresh_token"));
        }
        LoginResponse loginResponse = authService.handleSelectRole(refreshToken, form.getRole());
        return buildLoginResponseWithCookie(loginResponse);
    }

    /*@PostMapping("/signup")
    public ResponseEntity<String> signup(@RequestBody SignupForm form) {
        authService.handleSignup(form);
        return ResponseEntity.ok("success");
    }*/

    @PostMapping("/sign-out")
    public ResponseEntity<ApiResponse<Void>> signOut(
            @CookieValue(value = "refreshToken", required = false) String refreshToken) {
        if (refreshToken == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.missing_refresh_token"));
        }
        authService.handleSignout(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(null, 0).toString())
                .body(ApiResponse.success("Sign out success!"));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<String>> refreshToken(
            @CookieValue(value = "refreshToken", required = false) String refreshToken
    ) {
        if (refreshToken == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.missing_refresh_token"));
        }
        LoginResponse refreshed = authService.refreshAccessToken(refreshToken);
        long timeout = Math.max(0, ChronoUnit.SECONDS.between(LocalDateTime.now(), refreshed.getExpiresAt()));
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(refreshed.getRefreshToken(), timeout).toString())
                .body(ApiResponse.data(refreshed.getAccessToken()));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordForm form) {
        log.info("POST /api/v1/auth/forgot-password for email: {}", form.getEmail());
        authService.handleForgotPassword(form.getEmail());
        // Always return success to prevent email enumeration
        return ResponseEntity.ok(ApiResponse.success("Yêu cầu đã được ghi nhận. Vui lòng kiểm tra email của bạn."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordForm form) {
        log.info("POST /api/v1/auth/reset-password");
        authService.handleResetPassword(form.getToken(), form.getNewPassword(), form.getConfirmPassword());
        return ResponseEntity.ok(ApiResponse.success("Đặt lại mật khẩu thành công."));
    }

    @GetMapping("/check-session")
    public ResponseEntity<ApiResponse<LoginResponse>> checkSession(
            @CookieValue(value = "refreshToken", required = false) String refreshToken
    ) {
        if (refreshToken == null) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.failure("MISSING_REFRESH_TOKEN", "Missing Refresh token cookie!"));
        }

        return ResponseEntity.ok(ApiResponse.data(authService.checkSession(refreshToken)));
        /*if (refreshToken == null) {
            return ResponseEntity.ok(ApiResponse.data(null));
        }*/

        /*try {
            LoginResponse loginResponse = authService.checkSession(refreshToken);
            return buildLoginResponseWithCookie(loginResponse);
        } catch (Exception e) {
            log.warn("Check session failed (token might be expired/invalid): {}", e.getMessage());
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(null, 0).toString())
                    .body(ApiResponse.data(null));
        }*/
    }

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<?>> healthCheck() {
        return ResponseEntity.ok(ApiResponse.success("Healthy"));
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private ResponseEntity<ApiResponse<LoginResponse>> buildLoginResponseWithCookie(LoginResponse loginResponse) {
        if (loginResponse.getFirstLoginToken() != null) {
            ResponseCookie firstLoginCookie = buildFirstLoginCookie(loginResponse.getFirstLoginToken(), 300);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, firstLoginCookie.toString())
                    .body(ApiResponse.data(loginResponse));
        }

        if (loginResponse.getRefreshToken() == null) {
            return ResponseEntity.ok(ApiResponse.data(loginResponse));
        }

        String refreshToken = loginResponse.getRefreshToken();
        long timeout = Math.max(0, ChronoUnit.SECONDS.between(LocalDateTime.now(), loginResponse.getExpiresAt()));
        ResponseCookie refreshTokenCookie = buildRefreshCookie(refreshToken, timeout);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
                .body(ApiResponse.data(loginResponse));
    }

    private ResponseCookie buildRefreshCookie(String value, long maxAge) {
        return ResponseCookie.from("refreshToken", value)
                .httpOnly(true)
                .secure(isProduction())
                .path("/api/v1/auth")
                .maxAge(maxAge)
                .sameSite(Cookie.SameSite.LAX.attributeValue())
                .build();
    }

    private ResponseCookie buildFirstLoginCookie(String value, long maxAge) {
        return ResponseCookie.from("firstLoginToken", value)
                .httpOnly(true)
                .secure(isProduction())
                .path("/api/v1/auth/change-password/first-login")
                .maxAge(maxAge)
                .sameSite(Cookie.SameSite.LAX.attributeValue())
                .build();
    }

    private boolean isProduction() {
        return profile != null && profile.equals("prod");
    }
}