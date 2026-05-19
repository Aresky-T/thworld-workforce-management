package com.thworld.common_service.enumerate;

public enum BranchLevel implements EnumClass<String> {
    HEADQUARTER("HQT"), // Trụ sở chính
    REGIONAL("REG"), // Khu vực
    BRANCH("BRA"), // Chi nhánh
    DEPARTMENT("DEP"); // Phòng ban

    private final String id;

    BranchLevel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static BranchLevel fromId(String id) {
        for (BranchLevel branchLevel : BranchLevel.values()) {
            if (branchLevel.getId().equals(id)) {
                return branchLevel;
            }
        }
        return null;
    }
}
