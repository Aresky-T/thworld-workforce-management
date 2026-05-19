package com.thworld.scheduling_service.enumerate;

public enum ScheduleStatus implements EnumClass<String> {
    //DRAFT("DRAFT"),
    //REVIEW("REVIEW"),
    GENERATING("GENERATING"),
    FAILED("FAILED"),
    COMPLETED("COMPLETED"),
    PUBLISHED("PUBLISHED"),
    ARCHIVED("ARCHIVED");

    private final String id;

    ScheduleStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ScheduleStatus fromId(String id) {
        for (ScheduleStatus value : ScheduleStatus.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
