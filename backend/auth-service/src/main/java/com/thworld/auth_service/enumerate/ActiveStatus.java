package com.thworld.auth_service.enumerate;

public enum ActiveStatus {
    ACTIVE("A"),
    DEACTIVE("D");

    private final String id;

    ActiveStatus(String id) {
        this.id = id;
    }

    public String getId() {
        return id;
    }

    public static ActiveStatus fromId(String id) {
        for (ActiveStatus status : ActiveStatus.values()) {
            if (status.getId().equals(id)) {
                return status;
            }
        }
        return null;
    }
}
