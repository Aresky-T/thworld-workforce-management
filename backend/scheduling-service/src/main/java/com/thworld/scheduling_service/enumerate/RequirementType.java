package com.thworld.scheduling_service.enumerate;

/**
 * Đại diện cho các loại yêu cầu lập lịch phổ biến trong thực tế.
 */
public enum RequirementType implements EnumClass<String> {
    BY_POSITION("BY_POSITION"),
    BY_SKILLS("BY_SKILLS");

    private final String id;

    RequirementType(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static RequirementType fromId(String id) {
        for (RequirementType value : RequirementType.values()) {
            if (value.id.equals(id)) {
                return value;
            }
        }
        return null;
    }
}
