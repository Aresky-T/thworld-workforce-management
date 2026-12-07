package com.thworld.common_service.notification;

import com.thworld.common_service.enumerate.NotificationScope;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public interface NotificationScopeResolver {
    NotificationScope getScopeType();
    Set<UUID> getTargetUserIds(NotificationScopeContext context, Map<String, List<UUID>> groupUserIdsMap);
}
