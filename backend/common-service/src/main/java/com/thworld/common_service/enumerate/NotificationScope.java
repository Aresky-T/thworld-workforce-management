package com.thworld.common_service.enumerate;

public enum NotificationScope implements EnumClass<String> {
    SAME_BRANCH("SAME_BRANCH"),  // Người nhận cùng chi nhánh với người gửi
    ALL("ALL");                  // Toàn bộ user trong permitted groups (broadcast);

    NotificationScope(String id) {
        this.id = id;
    }

    private final String id;

    @Override
    public String getId() {
        return id;
    }

    public static NotificationScope fromId(String id) {
        for (NotificationScope scope : NotificationScope.values()) {
            if (scope.getId().equals(id)) {
                return scope;
            }
        }
        return  null;
    }
}
