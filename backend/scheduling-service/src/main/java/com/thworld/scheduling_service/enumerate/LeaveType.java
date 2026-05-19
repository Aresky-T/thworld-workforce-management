package com.thworld.scheduling_service.enumerate;

public enum LeaveType implements EnumClass<String> {
    SHIFT_LEAVE("SHIFT_LEAVE"),
    ANNUAL_LEAVE("ANNUAL_LEAVE"),
    SICK_LEAVE("SICK_LEAVE"),
    PERSONAL("PERSONAL"),
    UNPAID("UNPAID"),
    MATERNITY("MATERNITY");

    private final String id;

    LeaveType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static LeaveType fromId(String id) {
        for (LeaveType value : LeaveType.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
