package com.thworld.scheduling_service.enumerate;

public enum LeaveKind implements EnumClass<String> {
    DAILY("DAILY"),
    SHIFT("SHIFT");

    private final String id;

    LeaveKind(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static LeaveKind fromId(String id) {
        for (LeaveKind value : LeaveKind.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
