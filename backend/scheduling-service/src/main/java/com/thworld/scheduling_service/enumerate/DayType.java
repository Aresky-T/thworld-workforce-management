package com.thworld.scheduling_service.enumerate;

public enum DayType implements EnumClass<String> {
    WEEKDAY("WEEKDAY"),
    WEEKEND("WEEKEND"),
    HOLIDAY("HOLIDAY"),
    SPECIFIC_DATE("SPECIFIC_DATE");

    private final String id;

    DayType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static DayType fromId(String id) {
        for (DayType value : DayType.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
