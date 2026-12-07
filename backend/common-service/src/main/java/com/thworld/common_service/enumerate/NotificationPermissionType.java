package com.thworld.common_service.enumerate;

public enum NotificationPermissionType implements EnumClass<String> {
    RECEIVER("RECEIVER"),
    SENDER("SENDER"),
    ALL("ALL");

    private final String id;

    NotificationPermissionType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static NotificationPermissionType fromId(String id) {
        for (NotificationPermissionType type : NotificationPermissionType.values()) {
            if (type.getId().equals(id)) {
                return type;
            }
        }

        return null;
    }
}
