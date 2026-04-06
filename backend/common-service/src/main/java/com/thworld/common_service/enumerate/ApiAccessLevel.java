package com.thworld.common_service.enumerate;

public enum ApiAccessLevel implements EnumClass<String> {
    PUBLIC("P0"), // cho phép truy cập
    AUTHENTICATED("P1"), // cần xác thực
    BASED_ROLE("P2"); // cẫn xác thực + danh sách quyền

    private final String id;

    ApiAccessLevel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ApiAccessLevel fromId(String id) {
        for (ApiAccessLevel apiAccessLevel : ApiAccessLevel.values()) {
            if (apiAccessLevel.getId().equals(id)) {
                return apiAccessLevel;
            }
        }
        return null;
    }
}
