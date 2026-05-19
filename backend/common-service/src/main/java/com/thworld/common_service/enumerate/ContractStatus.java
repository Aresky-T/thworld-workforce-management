package com.thworld.common_service.enumerate;

public enum ContractStatus implements EnumClass<String> {
    DRAFT("D"), // Nháp, dự thảo
    PENDING_SIGNATURE("P"), // Chờ ký kết
    ACTIVE("A"), // Có hiệu lực
    SUSPENDED("S"), // Tạm dừng
    COMPLETED("C"), // Hoàn thành
    TERMINATED_EARLY("T"); // Chấm dứt trước thời hạn

    private final String id;

    ContractStatus(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ContractStatus fromId(String id) {
        for (ContractStatus status : ContractStatus.class.getEnumConstants()) {
            if (status.id.equals(id)) {
                return status;
            }
        }

        return null;
    }
}
