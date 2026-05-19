package com.thworld.scheduling_service.enumerate;

public enum TrafficSource implements EnumClass<String> {
    MANUAL("MANUAL"),
    HISTORICAL_DATA("HISTORICAL_DATA"),
    TICKETING_SYSTEM("TICKETING_SYSTEM");

    private final String id;

    TrafficSource(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static TrafficSource fromId(String id) {
        for (TrafficSource value : TrafficSource.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
