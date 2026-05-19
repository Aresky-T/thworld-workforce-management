package com.thworld.auth_service.entity.auditor;

import java.time.LocalDateTime;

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
