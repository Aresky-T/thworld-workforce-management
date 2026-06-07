package com.thworld.common_service.enumerate;

public enum SenderType implements EnumClass<String> {
    SYSTEM("SYSTEM"),
    ADMIN("ADMIN"),
    SERVICE("SERVICE"),
    MANAGER("MANAGER"),
    STAFF("STAFF"),
    USER("USER");

    private final String id;

    SenderType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static SenderType fromId(String id) {
        for (SenderType st : SenderType.values()) {
            if (st.getId().equals(id)) {
                return st;
            }
        }
        return null;
    }
}
