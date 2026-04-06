package com.thworld.auth_service.controller;

import com.thworld.auth_service.dto.ApiResponse;
import com.thworld.auth_service.dto.LoginForm;
import com.thworld.auth_service.dto.LoginResponse;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.jwt.JwtUtils;
import com.thworld.auth_service.service.auth.AuthService;
import com.thworld.auth_service.util.GeneralResources;
import jakarta.ws.rs.core.HttpHeaders;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.server.Cookie;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;
    private final JwtUtils jwtUtils;

    @Value("${spring.profiles.active}")
    private String profile;

    @GetMapping("/validate-token")
    public Mono<ResponseEntity<ApiResponse<?>>> validateAccessToken(@RequestHeader("Authorization") String authHeader) {
        return GeneralResources.getTokenFromAuthorizationHeader(authHeader)
                .flatMap(authService::validateAccessToken)
                .map(isValid -> ResponseEntity.ok(ApiResponse.data(isValid)));
    }

    @PostMapping("/signin")
    public Mono<ResponseEntity<ApiResponse<String>>> login(
            ServerWebExchange exchange,
            @RequestBody LoginForm form
    ) {
        ServerHttpRequest request = exchange.getRequest();
        log.info("IP: {}", request.getRemoteAddress().toString());
        return authService.handleSignin(form)
                .flatMap(this::buildLoginResponseWithCookie);
    }

    /*@PostMapping("/signup")
    public Mono<ResponseEntity<String>> signup(@RequestBody SignupForm form) {
        return authService.handleSignup(form).thenReturn(ResponseEntity.ok("success"));
    }*/

    @PostMapping("/sign-out")
    public Mono<ResponseEntity<ApiResponse<Void>>> signOut(@CookieValue("refreshToken") String refreshToken) {
        return Mono.just(refreshToken)
                .switchIfEmpty(Mono.error(new AuthException("Missing refresh token")))
                .flatMap(authService::handleSignout)
                .onErrorResume(e -> Mono.error(new AuthException("Sign out failed")))
                .then(Mono.fromCallable(() -> ResponseEntity.ok()
                        .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(null, 0).toString())
                        .body(ApiResponse.success("Sign out success!"))));
    }

    @PostMapping("/refresh-token")
    public Mono<ResponseEntity<ApiResponse<String>>> refreshToken(@CookieValue("refreshToken") String refreshToken) {
        return Mono.just(refreshToken)
                .switchIfEmpty(Mono.error(new AuthException("Missing refresh token")))
                .flatMap(authService::refreshAccessToken)
                .map(ApiResponse::data)
                .map(ResponseEntity::ok);
    }

    /*@PatchMapping("/forgot-password")
    public Mono<ResponseEntity<?>> forgotPassword(@RequestParam String email) {
        return authService.handleForgotPassword(email).map(ResponseEntity::ok);
    }*/

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<?>> healthCheck() {
        return ResponseEntity.ok(ApiResponse.success("Healthy"));
    }

    /**
     * Trả về accessToken (String + Cookie), refreshToken (Cookie)
     */
    private Mono<ResponseEntity<ApiResponse<String>>> buildLoginResponseWithCookie(LoginResponse loginResponse) {
        String refreshToken = loginResponse.getRefreshToken();
        long timeout = ChronoUnit.SECONDS.between(loginResponse.getExpiresAt(), LocalDateTime.now());
        ResponseCookie refreshTokenCookie = buildRefreshCookie(refreshToken, timeout);

        return Mono.just(ResponseEntity.ok()
                        .header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
                        .body(ApiResponse.data(loginResponse.getAccessToken())));
    }

    private ResponseCookie buildRefreshCookie(String value, long maxAge) {
        return ResponseCookie.from("refreshToken", value)
                .httpOnly(true)
                .secure(isProduction()) // false nếu đang dev HTTP, true cho HTTPS
                .path("/api/v1/auth/") // chỉ gửi khi gọi
                .maxAge(maxAge)    // 7 ngày
                .sameSite(Cookie.SameSite.STRICT.attributeValue()) // hoặc "Lax" nếu cần redirect giữa domain
                .build();
    }

    private boolean isProduction() {
        return profile != null && profile.equals("prod");
    }
}
