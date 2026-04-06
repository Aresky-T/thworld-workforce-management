package com.thworld.common_service.enumerate;

public enum ApiMethod implements EnumClass<String> {
    GET("GET"),
    POST("POST"),
    PUT("PUT"),
    PATCH("PATCH"),
    DELETE("DELETE"),
    OPTIONS("OPTIONS"),;

    private final String id;

    ApiMethod(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static ApiMethod fromId(String id) {
        for (ApiMethod apiMethod : ApiMethod.values()) {
            if (apiMethod.getId().equals(id)) {
                return apiMethod;
            }
        }

        return null;
    }
}
