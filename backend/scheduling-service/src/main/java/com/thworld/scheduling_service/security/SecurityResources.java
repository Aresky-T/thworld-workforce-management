package com.thworld.scheduling_service.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityResources {
    /**
     * Get current authenticated user from SecurityContext.
     * Returns "system" if no authenticated user found.
     */
    public String getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null && authentication.isAuthenticated()
                && authentication.getPrincipal() != null
                && !"anonymousUser".equals(authentication.getPrincipal())) {

            if (authentication.getPrincipal() instanceof SecurityUser user) {
                return user.getUsername();
            }

            return authentication.getName();
        }

        return "system";
    }
}
