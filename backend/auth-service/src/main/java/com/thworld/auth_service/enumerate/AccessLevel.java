package com.thworld.auth_service.enumerate;

public enum AccessLevel implements EnumClass<String> {
    PUBLIC("P0"), // cho phép truy cập
    AUTHENTICATED("P1"), // cần xác thực
    BASED_ROLE("P2"); // cẫn xác thực + danh sách quyền

    private final String id;

    AccessLevel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static AccessLevel fromId(String id) {
        for (AccessLevel apiAccessLevel : AccessLevel.values()) {
            if (apiAccessLevel.getId().equals(id)) {
                return apiAccessLevel;
            }
        }
        return null;
    }
}
