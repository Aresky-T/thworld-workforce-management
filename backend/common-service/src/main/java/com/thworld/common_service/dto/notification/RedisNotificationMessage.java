package com.thworld.common_service.dto.notification;

import com.thworld.common_service.entity.Staff;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RedisNotificationMessage {
    private String templateCode;
    private Staff sender;
    private List<Staff> receivers;
    private String senderType; // SYSTEM, MANAGER, STAFF, SERVICE
    private String entityType; // SCHEDULE, SHIFT, LEAVE_REQUEST, SWAP_REQUEST, SHIFT_TRANSFER, ACCOUNT
    private UUID entityId;
    private String groupKey;
    private int priority; // 0, 1, 2
    private Map<String, String> templateVariables;
    private LocalDateTime expiresAt;
}
