package com.thworld.common_service.notification.resolver;

import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.NotificationScope;
import com.thworld.common_service.notification.AbstractNotificationScopeResolver;
import com.thworld.common_service.notification.NotificationScopeContext;
import com.thworld.common_service.utils.GeneralResources;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class SameBranchScopeResolver extends AbstractNotificationScopeResolver {

    @Override
    protected Set<UUID> resolveCandidateAccountIds(NotificationScopeContext context) {
        Staff sender = context.getSender();
        List<Staff> receivers = context.getReceivers();

        if (sender == null || GeneralResources.isNullOrEmpty(receivers)) {
            return Collections.emptySet();
        }

        return receivers.stream()
                .filter(receiver -> Objects.equals(receiver.getBranch().getId(), sender.getBranch().getId()))
                .map(Staff::getAccountId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    @Override
    public NotificationScope getScopeType() {
        return NotificationScope.SAME_BRANCH;
    }
}
