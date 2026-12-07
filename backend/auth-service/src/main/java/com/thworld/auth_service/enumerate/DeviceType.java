package com.thworld.auth_service.enumerate;

public enum DeviceType implements EnumClass<String> {
    DESKTOP("DESKTOP"),
    MOBILE("MOBILE"),
    TABLET("TABLET"),
    UNKNOWN("UNKNOWN");

    private final String id;

    DeviceType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static DeviceType fromId(String id) {
        if (id == null) {
            return UNKNOWN;
        }
        for (DeviceType type : DeviceType.values()) {
            if (type.getId().equalsIgnoreCase(id)) {
                return type;
            }
        }
        return UNKNOWN;
    }
}
