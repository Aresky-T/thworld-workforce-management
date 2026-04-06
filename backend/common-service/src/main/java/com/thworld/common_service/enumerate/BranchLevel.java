package com.thworld.common_service.enumerate;

public enum BranchLevel implements EnumClass<String> {
    ;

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
