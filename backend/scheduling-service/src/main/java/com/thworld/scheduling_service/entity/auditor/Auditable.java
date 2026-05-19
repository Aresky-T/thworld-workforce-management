package com.thworld.scheduling_service.entity.auditor;

import java.time.LocalDateTime;

public interface Auditable {
    String getCreatedBy();
    void setCreatedBy(String createdBy);

    LocalDateTime getCreatedAt();
    void setCreatedAt(LocalDateTime createdAt);

    String getModifiedBy();
    void setModifiedBy(String modifiedBy);

    LocalDateTime getModifiedAt();
    void setModifiedAt(LocalDateTime modifiedAt);
}
