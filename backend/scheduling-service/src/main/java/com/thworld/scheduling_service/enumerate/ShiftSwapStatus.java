package com.thworld.scheduling_service.enumerate;

public enum ShiftSwapStatus implements EnumClass<String> {
    OPEN("OPEN"),
    ACCEPTED("ACCEPTED"),
    APPROVED("APPROVED"),
    REJECTED("REJECTED"),
    COMPLETED("COMPLETED"),
    CANCELLED("CANCELLED"),
    EXPIRED("EXPIRED");

    private final String id;

    ShiftSwapStatus(String id) { this.id = id; }

    @Override
    public String getId() { return id; }

    public static ShiftSwapStatus fromId(String id) {
        for (ShiftSwapStatus value : ShiftSwapStatus.values()) {
            if (value.id.equals(id)) return value;
        }
        return null;
    }
}
