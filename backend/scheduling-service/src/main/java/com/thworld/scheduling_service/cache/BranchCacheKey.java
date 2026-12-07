package com.thworld.scheduling_service.cache;

import java.util.UUID;

public record BranchCacheKey(
        UUID branchId,
        String branchCode,
        boolean withStaffs,
        boolean withShifts,
        boolean withZones
){}
