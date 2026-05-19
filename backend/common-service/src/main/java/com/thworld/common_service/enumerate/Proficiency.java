package com.thworld.common_service.enumerate;

public enum Proficiency implements EnumClass<String> {
    BASIC("BASIC"),
    INTERMEDIATE("INTERMEDIATE"),
    ADVANCED("ADVANCED"),
    EXPERT("EXPERT");

    private final String id;

    Proficiency(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static Proficiency fromId(String id) {
        for (Proficiency proficiency : Proficiency.values()) {
            if (proficiency.getId().equals(id)) {
                return proficiency;
            }
        }
        return null;
    }
}
