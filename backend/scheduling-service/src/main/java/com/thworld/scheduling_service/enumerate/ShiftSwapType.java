package com.thworld.scheduling_service.enumerate;

/**
 * Loại hoán đổi ca
 */
public enum ShiftSwapType implements EnumClass<String> {
    SWAP("SWAP"),
    GIVE("GIVE");

    private final String id;

    ShiftSwapType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ShiftSwapType fromId(String id) {
        for (ShiftSwapType value : ShiftSwapType.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
