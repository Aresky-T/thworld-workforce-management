package com.thworld.common_service.entity.auditor;

import com.thworld.common_service.security.SecurityUser;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;

/**
 * JPA Entity Listener for auditing entity changes.
 * Automatically sets createdAt, createdBy, modifiedAt, modifiedBy fields.
 */
@Slf4j
public class EntityAuditListener {

    @PrePersist
    public void prePersist(Object entity) {
        log.debug("PrePersist called for entity: {}", entity.getClass().getSimpleName());
        
        LocalDateTime now = LocalDateTime.now();
        String currentUser = getCurrentUser();

        if (entity instanceof Auditable auditable) {
            if (auditable.getCreatedAt() == null) {
                auditable.setCreatedAt(now);
                auditable.setModifiedAt(now);
            }
            if (!StringUtils.hasText(auditable.getCreatedBy())) {
                auditable.setCreatedBy(currentUser);
                auditable.setModifiedBy(currentUser);
            }
        }
    }

    @PreUpdate
    public void preUpdate(Object entity) {
        log.debug("PreUpdate called for entity: {}", entity.getClass().getSimpleName());
        
        LocalDateTime now = LocalDateTime.now();
        String currentUser = getCurrentUser();

        if (entity instanceof Auditable auditable) {
            auditable.setModifiedAt(now);
            auditable.setModifiedBy(currentUser);
        }
    }

    /**
     * Get current authenticated user from SecurityContext.
     * Returns "system" if no authenticated user found.
     */
    private String getCurrentUser() {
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
