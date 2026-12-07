package com.thworld.scheduling_service.security;

import com.thworld.scheduling_service.service.common.CommonGrpcService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class SecurityResources {
    private final CommonGrpcService commonGrpcService;

    /**
     * Get current authenticated user from SecurityContext.
     * Returns "system" if no authenticated user found.
     */
    public String getCurrentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getPrincipal() == null || !authentication.isAuthenticated()) return null;

        if ("anonymousUser".equals(authentication.getPrincipal())) return "anonymousUser";

        if (authentication.getPrincipal() instanceof SecurityUser user) {
            return user.getUsername();
        }

        return authentication.getName();
    }

    public UUID getCurrentUserId() {
        SecurityUser currentUser = getCurrentUser();
        return currentUser == null ? null : currentUser.getId();
    }

    public SecurityUser getSecurityUserFromSecurityContext() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof SecurityUser securityUser) {
            return securityUser;
        }
        return null;
    }

    public String getUserRoleFromSecurityContext() {
        // SecurityUser user = getSecurityUserFromSecurityContext();
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return getUserRoleFromAuthentication(auth);
    }

    public String getUserRoleFromAuthentication(Authentication auth) {
        if (auth == null) return null;
        return auth.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .filter(a -> org.springframework.util.StringUtils.hasText(a) && a.startsWith("ROLE_"))
                .map(a -> a.substring(5))  // Bỏ prefix "ROLE_"
                .findFirst()
                .orElse(null);
    }

    public String getUserRoleFromSecurityUser(SecurityUser user) {
        if (user == null) return null;
        return user.getAuthorities()
                .stream()
                .map(CustomGrantedAuthority::getAuthority)
                .filter(a -> org.springframework.util.StringUtils.hasText(a) && a.startsWith("ROLE_"))
                .map(a -> a.substring(5))  // Bỏ prefix "ROLE_"
                .findFirst()
                .orElse(null);
    }

    public SecurityUser getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) return null;
        if (authentication.getPrincipal() != null && authentication.getPrincipal() instanceof SecurityUser user) return user;
        return null;
    }
}
