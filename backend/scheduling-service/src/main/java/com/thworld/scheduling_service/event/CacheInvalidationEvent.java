package com.thworld.scheduling_service.event;

import lombok.Data;

@Data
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
