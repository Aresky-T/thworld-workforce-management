package com.thworld.auth_service.enumerate;

public enum ViewFunctionType implements EnumClass<String> {
    MENU_ITEM("MENU_ITEM"),
    MENU_GROUP("MENU_GROUP");

    private final String id;

    ViewFunctionType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ViewFunctionType fromId(String id) {
        for (ViewFunctionType e : ViewFunctionType.values()) {
            if (e.getId().equalsIgnoreCase(id) || e.name().equalsIgnoreCase(id)) {
                return e;
            }
        }
        return null;
    }
}
