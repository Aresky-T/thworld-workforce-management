package com.thworld.common_service.enumerate;

public enum Channel implements EnumClass<String> {
    IN_APP("IN_APP"),
    EMAIL("EMAIL");

    private final String id;

    Channel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static Channel fromId(String id) {
        for (Channel c : Channel.values()) {
            if (c.getId().equals(id)) {
                return c;
            }
        }
        return null;
    }
}
