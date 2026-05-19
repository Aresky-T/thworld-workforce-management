package com.thworld.scheduling_service.enumerate;

public enum TrafficLevel implements EnumClass<String> {
    LOW("LOW"),
    MEDIUM("MEDIUM"),
    HIGH("HIGH"),
    PEAK("PEAK");

    private final String id;

    TrafficLevel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static TrafficLevel fromId(String id) {
        for (TrafficLevel value : TrafficLevel.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
