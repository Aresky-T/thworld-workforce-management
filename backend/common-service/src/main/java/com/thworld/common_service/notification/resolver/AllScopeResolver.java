package com.thworld.common_service.notification.resolver;

import com.thworld.common_service.enumerate.NotificationScope;

import com.thworld.common_service.notification.NotificationScopeContext;
import com.thworld.common_service.notification.NotificationScopeResolver;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class AllScopeResolver implements NotificationScopeResolver {


    @Override
    public Set<UUID> getTargetUserIds(NotificationScopeContext context, Map<String, List<UUID>> groupUserIdsMap) {
        return groupUserIdsMap.values().stream()
                .flatMap(Collection::stream)
                .collect(Collectors.toSet());
    }

    @Override
    public NotificationScope getScopeType() {
        return NotificationScope.ALL;
    }
}
