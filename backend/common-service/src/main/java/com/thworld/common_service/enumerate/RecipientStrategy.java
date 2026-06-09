package com.thworld.common_service.enumerate;

public enum RecipientStrategy implements EnumClass<String> {
    ALL_USERS("ALL_USERS", "Gửi cho tất cả người dùng (Users) trong hệ thống"),
    ALL_STAFFS("ALL_STAFFS", "Gửi cho tất cả nhân viên (Staffs) trong hệ thống"),
    SPECIFIC_BRANCH("SPECIFIC_BRANCH", "Gửi cho tất cả nhân viên của branch chỉ định"),
    DIRECT_MANAGER("DIRECT_MANAGER", "Gửi lên quản lý trực tiếp"),
    ALL_SUBORDINATES("ALL_SUBORDINATES", "Gửi xuống toàn bộ cấp dưới"),
    SPECIFIC_USER_ROLES("SPECIFIC_USER_ROLES", "Gửi theo user role (MANAGER, ADMIN...)"),
    EVENT_PARTICIPANTS("EVENT_PARTICIPANTS", "Gửi cho những người liên quan trực tiếp đến event"),
    ;

    private final String id;
    private final String nameVi;

    RecipientStrategy(String id, String nameVi) {
        this.id = id;
        this.nameVi = nameVi;
    }

    @Override
    public String getId() {
        return id;
    }

    public String getNameVi() {
        return nameVi;
    }

    public static RecipientStrategy fromId(String id) {
        for (RecipientStrategy rs : RecipientStrategy.values()) {
            if (rs.getId().equals(id)) {
                return rs;
            }
        }

        return null;
    }
}
