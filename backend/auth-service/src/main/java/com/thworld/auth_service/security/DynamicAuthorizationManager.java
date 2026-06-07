package com.thworld.auth_service.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationResult;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.function.Supplier;

@Slf4j
@Component
@RequiredArgsConstructor
public class DynamicAuthorizationManager implements AuthorizationManager<RequestAuthorizationContext> {
    private final DynamicSecurityService dynamicSecurityService;

    @Override
    public @Nullable AuthorizationResult authorize(Supplier<? extends @Nullable Authentication> authentication, RequestAuthorizationContext context) {
        // 1. Get current authentication
        Authentication currentAuth = authentication.get();
        if (currentAuth == null || !currentAuth.isAuthenticated()) {
            return new AuthorizationDecision(false);
        }

        log.debug("Checking authorization for user: {} to URI: {}", currentAuth.getName(), context.getRequest().getRequestURI());

        // 2. Extract roles (authorities)
        List<String> roles = currentAuth.getAuthorities().stream()
                .map(org.springframework.security.core.GrantedAuthority::getAuthority)
                .filter(Objects::nonNull)
                .toList();

        if (roles.isEmpty()) {
            log.warn("User {} has no roles", currentAuth.getName());
            return new AuthorizationDecision(false);
        }

        // 3. Check for full access (SuperAdmin logic)
        Object principal = currentAuth.getPrincipal();
        if (principal instanceof SecurityUser securityUser) {
            boolean hasFullAccessApi = securityUser.getAuthorities().stream()
                    .anyMatch(CustomGrantedAuthority::getFullAccessApi);

            if (hasFullAccessApi) {
                log.info("Access GRANTED to user {} (Full Access API)", currentAuth.getName());
                return new AuthorizationDecision(true);
            }
        }

        // 4. Check dynamic permissions from DB (via DynamicSecurityService)
        List<String> apiAllowedRoles = dynamicSecurityService.getAllowedRoles(context.getRequest());
        if (apiAllowedRoles.isEmpty()) {
            // If no roles are required, it might be a public API or a newly added API not in DB
            log.debug("No specific roles required for URI: {}. Defaulting to DENY.", context.getRequest().getRequestURI());
            return new AuthorizationDecision(false);
        }

        boolean hasAccess = roles.stream().anyMatch(role ->
                apiAllowedRoles.getFirst().equals("ROLE_ANONYMOUS")
                        || apiAllowedRoles.getFirst().equals("PERMIT_ALL")
                        || apiAllowedRoles.getFirst().equals("ROLE_ALL_GROUP")
                        || apiAllowedRoles.contains(role));
        
        if (hasAccess) {
            log.info("Access GRANTED to user {} for URI: {}", currentAuth.getName(), context.getRequest().getRequestURI());
        } else {
            log.warn("Access DENIED to user {} for URI: {}. Required roles: {}, User roles: {}", 
                    currentAuth.getName(), context.getRequest().getRequestURI(), apiAllowedRoles, roles);
        }
        // Collection<? extends GrantedAuthority> authorities = currentAuth.getAuthorities();
        // if (authorities.isEmpty()) {
        //     return new AuthorizationDecision(false);
        // }

        // List<String> roles = authorities.stream()
        //         .map(GrantedAuthority::getAuthority)
        //         .filter(Objects::nonNull)
        //         .map(auth -> auth.replace("ROLE_", ""))
        //         .toList();

        // boolean hasFullAccessApi = roles.stream().allMatch(dynamicSecurityService::isFullAccessApiGroup);
        // if (hasFullAccessApi) {
        //     return new AuthorizationDecision(true);
        // }

        // List<String> requiredRoles = dynamicSecurityService.getAllowedRoles(context.getRequest());
        // boolean hasAccess = requiredRoles.stream().anyMatch(roles::contains);
        return new AuthorizationDecision(hasAccess);
    }
}
