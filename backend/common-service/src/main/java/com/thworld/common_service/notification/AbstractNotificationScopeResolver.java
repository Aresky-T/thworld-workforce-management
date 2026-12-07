package com.thworld.common_service.notification;

import com.thworld.common_service.entity.Staff;

import java.util.*;
import java.util.stream.Collectors;

public abstract class AbstractNotificationScopeResolver implements NotificationScopeResolver {

    protected abstract Set<UUID> resolveCandidateAccountIds(NotificationScopeContext context);

    public final Set<UUID> getTargetUserIds(
            NotificationScopeContext context,
            Map<String, List<UUID>> allowedGroupUserIdsMap
    ) {
        Set<UUID> candidates = resolveCandidateAccountIds(context);
        return allowedGroupUserIdsMap.values().stream()
                .flatMap(Collection::stream).distinct()
                .filter(candidates::contains)
                .collect(Collectors.toSet());
    }
}
