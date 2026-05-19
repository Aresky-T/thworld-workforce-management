package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.dto.auth.LoginForm;
import com.thworld.auth_service.dto.auth.LoginResponse;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.service.auth.AuthService;
import com.thworld.auth_service.util.GeneralResources;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.server.Cookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;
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
    public ResponseEntity<ApiResponse<String>> login(
            HttpServletRequest request,
            @RequestBody LoginForm form) {
        log.info("IP: {}", request.getRemoteAddr());
        LoginResponse loginResponse = authService.handleSignin(form);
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
            throw new AuthException("Missing refresh token");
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
            throw new AuthException("Missing refresh token");
        }
        String newAccessToken = authService.refreshAccessToken(refreshToken);
        return ResponseEntity.ok(ApiResponse.data(newAccessToken));
    }

    /*@PatchMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestParam String email) {
        return ResponseEntity.ok(authService.handleForgotPassword(email));
    }*/

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<?>> healthCheck() {
        return ResponseEntity.ok(ApiResponse.success("Healthy"));
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private ResponseEntity<ApiResponse<String>> buildLoginResponseWithCookie(LoginResponse loginResponse) {
        String refreshToken = loginResponse.getRefreshToken();
        long timeout = ChronoUnit.SECONDS.between(LocalDateTime.now(), loginResponse.getExpiresAt());
        ResponseCookie refreshTokenCookie = buildRefreshCookie(refreshToken, timeout);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
                .body(ApiResponse.data(loginResponse.getAccessToken()));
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

    private boolean isProduction() {
        return profile != null && profile.equals("prod");
    }
}