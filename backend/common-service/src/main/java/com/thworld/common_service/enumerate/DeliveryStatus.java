package com.thworld.common_service.enumerate;

public enum DeliveryStatus implements EnumClass<String> {
    PENDING("PENDING"),
    SENT("SENT"),
    FAILED("FAILED"),
    SKIPPED("SKIPPED");

    private final String id;

    DeliveryStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static DeliveryStatus fromId(String id) {
        for (DeliveryStatus ds : DeliveryStatus.values()) {
            if (ds.getId().equals(id)) {
                return ds;
            }
        }
        return null;
    }
}
