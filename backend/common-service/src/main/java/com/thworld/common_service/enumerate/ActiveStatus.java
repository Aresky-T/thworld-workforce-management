package com.thworld.common_service.enumerate;

public enum ActiveStatus implements EnumClass<String> {
    ACTIVE("A"), // Hoạt động
    DEACTIVE("D"); // Ngừng hoạt động

    private final String id;

    ActiveStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ActiveStatus fromId(String id) {
        for (ActiveStatus status : ActiveStatus.values()) {
            if (status.id.equals(id)) {
                return status;
            }
        }

        return null;
    }
}
