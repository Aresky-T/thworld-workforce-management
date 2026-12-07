package com.thworld.common_service.security;

import com.thworld.common_service.dto.ApiResponse;
import com.thworld.common_service.utils.JwtUtils;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.data.redis.core.RedisTemplate;
import io.jsonwebtoken.Claims;

import java.io.IOException;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Filter xử lý xác thực người dùng qua JWT Token.
 * Trích xuất token từ header, xác thực và thiết lập thông tin người dùng vào
 * SecurityContext.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private static final String BEARER_PREFIX = "Bearer ";
    private static final String ROLE_PREFIX = "ROLE_";

    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;
    private final DynamicSecurityService securityService;
    private final RedisTemplate<String, Object> redisTemplate;
    private final SecurityContextRepository securityContextRepository = new RequestAttributeSecurityContextRepository();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        List<String> requestAllowedRoles = securityService.getAllowedRoles(request);
        if (!requestAllowedRoles.isEmpty() && requestAllowedRoles.getFirst().equals("ROLE_ANONYMOUS")) {
            if (SecurityContextHolder.getContext().getAuthentication() == null) {
                AnonymousAuthenticationToken anonymousAuth = new AnonymousAuthenticationToken(
                        "anonymous", "anonymousUser",
                        Collections.singletonList(new SimpleGrantedAuthority("ROLE_ANONYMOUS"))
                );
                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(anonymousAuth);
                SecurityContextHolder.setContext(context);
                securityContextRepository.saveContext(context, request, response);
            }
            filterChain.doFilter(request, response);
            return;
        }

        String token = getTokenFromRequest(request);

        if (token != null) {
            if (!jwtUtils.isValidToken(token)) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "Invalid authorization token");
                return;
            }

            Claims claims = jwtUtils.getClaimsFromToken(token);
            String tokenId = claims != null ? claims.getId() : null;
            if (tokenId == null) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "Invalid authorization token ID");
                return;
            }
            String redisKey = "thworld_auth_service:token_status:" + tokenId;
            Object status = redisTemplate.opsForValue().get(redisKey);
            if (!"ACTIVE".equals(String.valueOf(status))) {
                writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "Authorization token has been revoked or expired");
                return;
            }

            String username = jwtUtils.getSubjectFromToken(token);

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = userDetailsService.loadUserByUsername(username);
                if (userDetails.isEnabled()) {
                    String role = jwtUtils.getClaimsFromToken(token).get("role", String.class);
                    if (userDetails instanceof SecurityUser) {
                        Collection<String> userRoles = ((SecurityUser) userDetails).getRoles();
                        if (!userRoles.contains(role)) {
                            writeErrorResponse(response, HttpServletResponse.SC_UNAUTHORIZED, "Specified role is not authorized for current user");
                            return;
                        }
                    }

                    List<CustomGrantedAuthority> authorities = Collections.singletonList(
                            new CustomGrantedAuthority(ROLE_PREFIX.concat(role))
                    );
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails, null, authorities);

                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContext context = SecurityContextHolder.createEmptyContext();
                    context.setAuthentication(authentication);
                    SecurityContextHolder.setContext(context);
                    securityContextRepository.saveContext(context, request, response);
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private void writeErrorResponse(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(
                ApiResponse.failure("UNAUTHORIZED", message).toString()
        );
        response.getWriter().flush();
    }

    private String getTokenFromRequest(HttpServletRequest request) {
        String authorization = request.getHeader("Authorization");
        if (authorization != null && authorization.startsWith(BEARER_PREFIX)) {
            return authorization.substring(BEARER_PREFIX.length());
        }

        return null;
    }
}
