package com.thworld.scheduling_service.enumerate;

public enum ApproveStatus implements EnumClass<String> {
    APPROVED("A"), // PHÊ DUYỆT
    WAIT_FOR_APPROVE("N"), // CHỜ PHÊ DUYỆT
    REJECTED("R"), // TỪ CHỐI ("
    BACK("B"), //
    DECLINED("D"), // BỊ TỪ CHỐI
    DRAFT("S"), // BẢN THẢO
    CANCEL("C"), // HỦY
    // HOLD("H"),
    // SUCCESS_REMOVE_APPROVED("SRA"),
    // FAIL_REMOVE_APPROVED("FRA"),
    PROCESSING("PR"), // XỬ LÝ
    FAIL("F"); // Lỗi

    private final String id;

    ApproveStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ApproveStatus fromId(String id) {
        for (ApproveStatus value : ApproveStatus.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
