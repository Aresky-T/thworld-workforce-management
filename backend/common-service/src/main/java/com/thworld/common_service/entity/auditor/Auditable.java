package com.thworld.common_service.entity.auditor;

import java.time.LocalDateTime;

/**
 * Interface for entities that support auditing fields.
 * Entities implementing this interface will have createdAt, createdBy, modifiedAt, modifiedBy tracked automatically.
 */
public interface Auditable {
    
    LocalDateTime getCreatedAt();
    
    void setCreatedAt(LocalDateTime createdAt);
    
    String getCreatedBy();
    
    void setCreatedBy(String createdBy);
    
    LocalDateTime getModifiedAt();
    
    void setModifiedAt(LocalDateTime modifiedAt);
    
    String getModifiedBy();
    
    void setModifiedBy(String modifiedBy);
}
