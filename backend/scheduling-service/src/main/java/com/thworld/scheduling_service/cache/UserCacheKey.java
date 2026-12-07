package com.thworld.scheduling_service.cache;

import java.util.UUID;

public record UserCacheKey(UUID userId, String username, String email, boolean withRoleGroups) { }
