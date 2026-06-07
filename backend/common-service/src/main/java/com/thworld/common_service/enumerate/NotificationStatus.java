package com.thworld.common_service.enumerate;

public enum NotificationStatus implements EnumClass<String> {
    ACTIVE("ACTIVE"),
    EXPIRED("EXPIRED"),
    WITHDRAWN("WITHDRAWN");

    private final String id;

    NotificationStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static NotificationStatus fromId(String id) {
        for (NotificationStatus ns : NotificationStatus.values()) {
            if (ns.getId().equals(id)) {
                return ns;
            }
        }
        return null;
    }
}
