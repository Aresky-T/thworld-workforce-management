package com.thworld.common_service.enumerate;

public enum Gender implements EnumClass<String> {
    MALE("M"),
    FEMALE("F"),
    OTHER("O");

    private final String id;

    Gender(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static Gender fromId(String id) {
        for (Gender gender : Gender.values()) {
            if (gender.getId().equals(id)) {
                return gender;
            }
        }
        return null;
    }
}
