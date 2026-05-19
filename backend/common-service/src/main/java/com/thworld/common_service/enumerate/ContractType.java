package com.thworld.common_service.enumerate;

public enum ContractType implements EnumClass<String> {
    FULL_TIME("FULL_TIME"),
    PART_TIME("PART_TIME"),
    INTERN("INTERN"),
    PROBATION("PROBATION"),
    SEASONAL("SEASONAL");

    private final String id;

    ContractType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ContractType fromId(String id) {
        for (ContractType contractType : ContractType.values()) {
            if (contractType.getId().equals(id)) {
                return contractType;
            }
        }
        return null;
    }
}
