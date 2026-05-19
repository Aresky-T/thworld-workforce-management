package com.thworld.common_service.enumerate;

public enum ShiftType implements EnumClass<String> {
    MORNING("MORNING"),
    AFTERNOON("AFTERNOON"),
    EVENING("EVENING"),
    NIGHT("NIGHT"),
    FLEXIBLE("FLEXIBLE"),
    FULL_DAY("FULL_DAY"),
    REGULAR("REGULAR"),
    OVERTIME("OVERTIME"),
    SPLIT("SPLIT");

    private final String id;

    ShiftType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ShiftType fromId(String id) {
        for (ShiftType shiftType : ShiftType.values()) {
            if (shiftType.getId().equals(id)) {
                return shiftType;
            }
        }
        return null;
    }
}
