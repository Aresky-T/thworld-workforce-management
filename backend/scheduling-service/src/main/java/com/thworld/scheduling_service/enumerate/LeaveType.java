package com.thworld.scheduling_service.enumerate;

public enum LeaveType implements EnumClass<String> {
    SHIFT_LEAVE("SHIFT_LEAVE", "Nghỉ ca"),
    ANNUAL_LEAVE("ANNUAL_LEAVE", "Nghỉ phép năm"),
    SICK_LEAVE("SICK_LEAVE", "Nghỉ ốm"),
    PERSONAL("PERSONAL", "Lý do cá nhân"),
    UNPAID("UNPAID", "Nghỉ không lương"),
    MATERNITY("MATERNITY", "Nghỉ thai sản");

    private final String id;
    private final String nameVi;

    LeaveType(String id, String nameVi) {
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

    public static LeaveType fromId(String id) {
        for (LeaveType value : LeaveType.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
