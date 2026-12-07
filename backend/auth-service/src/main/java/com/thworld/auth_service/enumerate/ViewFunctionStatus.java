package com.thworld.auth_service.enumerate;

public enum ViewFunctionStatus implements EnumClass<String> {
    ACTIVE("A"),
    MAINTENANCE("M"),
    DEACTIVE("D1"),
    DEPRECATED("D2"),
    BETA("B");

    private final String id;

    ViewFunctionStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ViewFunctionStatus fromId(String id) {
        for (ViewFunctionStatus e : ViewFunctionStatus.values()) {
            if (e.getId().equals(id)) {
                return e;
            }
        }

        return null;
    }
}
