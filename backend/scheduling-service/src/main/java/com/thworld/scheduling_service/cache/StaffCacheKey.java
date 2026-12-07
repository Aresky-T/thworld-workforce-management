package com.thworld.scheduling_service.cache;

import java.util.UUID;

public record StaffCacheKey(
        UUID staffId,
        UUID accountId,
        UUID branchId,
        boolean withPosition,
        boolean withContract,
        boolean withSkills
) {
}