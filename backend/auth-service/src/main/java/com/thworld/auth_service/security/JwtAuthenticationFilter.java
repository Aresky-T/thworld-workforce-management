package com.thworld.auth_service.security;

import com.thworld.auth_service.dto.auth.ApiResponse;
import com.thworld.auth_service.util.JwtUtils;
import com.thworld.auth_service.util.GeneralResources;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import java.util.List;

/**
 * Filter xử lý xác thực người dùng qua JWT Token.
 * Trích xuất token từ header, xác thực và thiết lập thông tin người dùng vào {@link org.springframework.security.core.context.SecurityContext}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    // private static final String BEARER_PREFIX = "Bearer ";
    private static final String ROLE_PREFIX = "ROLE_";

    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String token = GeneralResources.getTokenFromRequest(request);
        if (token != null) {
            if (!jwtUtils.isValidToken(token)) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "Invalid authorization token");
                return;
            }

            Claims claims = jwtUtils.getClaimsFromToken(token);
            String username = claims.getSubject();
            log.debug("Token subject (username): {}", username);

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = userDetailsService.loadUserByUsername(username);
                if (userDetails.isEnabled()) {
                    String role = jwtUtils.getClaimsFromToken(token).get("role", String.class);
                    log.debug("Token role claim: {}", role);

                    List<CustomGrantedAuthority> authorities = Collections.singletonList(
                            new CustomGrantedAuthority(ROLE_PREFIX.concat(role))
                    );

                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails, null, authorities);
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.info("Successfully authenticated user: {} with roles: {}", username, authorities);
                } else {
                    log.warn("User {} is disabled", username);
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private void writeErrorResponse(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(ApiResponse.failure("UNAUTHORIZED", message).toString());
        response.getWriter().flush();
    }
}
