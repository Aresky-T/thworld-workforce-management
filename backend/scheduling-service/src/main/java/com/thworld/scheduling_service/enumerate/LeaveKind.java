package com.thworld.scheduling_service.enumerate;

public enum LeaveKind implements EnumClass<String> {
    DAILY("DAILY", "Nghỉ phép ngày"),
    SHIFT("SHIFT", "Nghỉ phép ca");

    private final String id;
    private final String nameVi;

    LeaveKind(String id, String nameVi) {
        this.id = id;
        this.nameVi = nameVi;
    }

    public String getNameVi() {
        return nameVi;
    }

    @Override
    public String getId() {
        return id;
    }

    public static LeaveKind fromId(String id) {
        for (LeaveKind value : LeaveKind.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
