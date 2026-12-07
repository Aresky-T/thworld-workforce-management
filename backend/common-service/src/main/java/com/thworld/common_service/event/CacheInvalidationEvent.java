package com.thworld.common_service.event;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CacheInvalidationEvent implements RedisPublishableEvent {
    private String entityType;
    private String staffId;
    private String branchId;
    private String branchCode;
    private String accountId;
    private String username;
    private String email;

    @Override
    public String getChannel() {
        return "common:cache:invalidate";
    }
}
