package com.thworld.scheduling_service.event.subscriber;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.scheduling_service.event.CacheInvalidationEvent;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.service.user.UserGrpcService;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class CacheInvalidationSubscriber implements MessageListener {
    private final UserGrpcService userGrpcService;
    private final CommonGrpcService commonGrpcService;
    private final ObjectMapper objectMapper;

    @Override
    public void onMessage(@NonNull Message message, byte @Nullable [] pattern) {
        try {
            CacheInvalidationEvent event = objectMapper.readValue(message.getBody(), CacheInvalidationEvent.class);
            switch (event.getEntityType()) {
                case "ACCOUNT" -> {
                    if (StringUtils.hasText(event.getAccountId())) {
                        userGrpcService.evictUserById(UUID.fromString(event.getAccountId()));
                    }
                    if (StringUtils.hasText(event.getUsername())) {
                        userGrpcService.evictUserByUsername(event.getUsername());
                    }
                    if (StringUtils.hasText(event.getEmail())) {
                        userGrpcService.evictUserByEmail(event.getEmail());
                    }
                }
                case "STAFF" -> {
                    if (StringUtils.hasText(event.getStaffId())) {
                        commonGrpcService.evictStaffById(UUID.fromString(event.getStaffId()));
                    }
                    if (StringUtils.hasText(event.getAccountId())) {
                        commonGrpcService.evictStaffByAccountId(UUID.fromString(event.getAccountId()));
                    }
                    if (StringUtils.hasText(event.getBranchId())) {
                        commonGrpcService.evictStaffsByBranchId(UUID.fromString(event.getBranchId()));
                    }
                }
                case "BRANCH" -> {
                    if (StringUtils.hasText(event.getBranchId())) {
                        commonGrpcService.evictBranchById(UUID.fromString(event.getBranchId()));
                    }
                    if (StringUtils.hasText(event.getBranchCode())) {
                        commonGrpcService.evictBranchByCode(event.getBranchCode());
                    }
                }
                case "FULL_REFRESH" -> {
                    commonGrpcService.evictAllStaffCaches();
                    commonGrpcService.evictAllBranchCaches();
                    userGrpcService.evictAllUserCaches();
                }
            }
            log.info("Cache invalidated: type={}, id={}", event.getEntityType(), event.getStaffId());
        } catch (Exception e) {
            log.error("Failed to process cache invalidation, {}", e.getMessage());
        }
    }
}
