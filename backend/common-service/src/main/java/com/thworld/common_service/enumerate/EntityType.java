package com.thworld.common_service.enumerate;

public enum EntityType implements EnumClass<String> {
    SCHEDULE("SCHEDULE"),
    DESIRED_SHIFT_REQUEST("DESIRED_SHIFT_REQUEST"),
    LEAVE_REQUEST("LEAVE_REQUEST"),
    SHIFT_SWAP_REQUEST("SHIFT_SWAP_REQUEST");

    private final String id;

    EntityType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static EntityType fromId(String id) {
        for (EntityType e : values())
            if (e.id.equals(id)) return e;
        return null;
    }
}
