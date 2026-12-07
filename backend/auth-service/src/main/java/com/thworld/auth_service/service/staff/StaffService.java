package com.thworld.auth_service.service.staff;

import java.util.UUID;

public interface StaffService {
    boolean existsStaffByAccountId(UUID accountId);
}
