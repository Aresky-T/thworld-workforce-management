package com.thworld.common_service.controller;

import com.thworld.common_service.dto.request.auth.LoginRequest;
import com.thworld.common_service.dto.response.ApiResponse;
import com.thworld.common_service.entity.Group;
import com.thworld.common_service.service.user.UserService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jwt.com.aresky.jwt.JwtUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Authentication Controller - Cung cấp API đăng nhập để lấy JWT token.
 * Controller này không inject service, chỉ sử dụng JwtUtils và AuthenticationManager.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "APIs for authentication and token management")
public class AuthController {

    private final JwtUtils jwtUtils;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;

    /**
     * POST /api/v1/auth/login - Đăng nhập và nhận access token
     * 
     * @param loginRequest chứa username và password
     * @return JWT access token và thông tin user
     */
    @PostMapping("/login")
    @Operation(summary = "Login", description = "Authenticate user and return JWT access token")
    public ResponseEntity<ApiResponse<String>> login(@Valid @RequestBody LoginRequest loginRequest) {
        log.info("Login attempt for username: {}", loginRequest.getUsername());

        try {
            // Xác thực username/password
            var user = userService.getUserByUsername(loginRequest.getUsername());

            if  (user == null) {
                throw new BadCredentialsException("Incorrect username!");
            }

            if  (!passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
                throw new BadCredentialsException("Incorrect password!");
            }

            // Lấy danh sách roles/authorities
            List<String> roles = user.getGroups().stream()
                    .map(Group::getCode)
                    .collect(Collectors.toList());

            // Lấy expiration time từ JwtUtils (nếu có method getter)
            long expiresIn = 86400L; // Default 24 hours (có thể lấy từ jwtUtils.getExpiration())
            Instant now = Instant.now();
            log.info("Login successful for username: {}", loginRequest.getUsername());

            // Tạo JWT token
            Claims claims = Jwts.claims().setSubject(loginRequest.getUsername());
            claims.setIssuedAt(Date.from(now));
            claims.setIssuer(loginRequest.getUsername());
            claims.setExpiration(Date.from(now.plusSeconds(expiresIn)));
            claims.put("roles", roles);

            String accessToken = jwtUtils.generateToken(claims);
            return ResponseEntity.ok(ApiResponse.data(accessToken));

        } catch (BadCredentialsException e) {
            log.error("Invalid credentials for username: {}", loginRequest.getUsername());
            return ResponseEntity.badRequest().body(ApiResponse.failure("UNAUTHORIZED", e.getMessage()));
        } catch (Exception e) {
            log.error("Login failed for username: {}", loginRequest.getUsername(), e);
            return ResponseEntity.internalServerError().body(ApiResponse.failure("UNAUTHORIZED", "Login failed: " + e.getMessage()));
        }
    }

    /**
     * GET /api/v1/auth/me - Lấy thông tin user hiện tại từ token
     */
    @GetMapping("/me")
    @Operation(summary = "Get Current User", description = "Get current authenticated user information")
    public ResponseEntity<ApiResponse<String>> getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("UNAUTHORIZED", "Not authenticated"));
        }

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();

        return ResponseEntity.ok(ApiResponse.data(userDetails.getUsername()));
    }
}
