package com.thworld.auth_service.dto.auth;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse <T> {
    private boolean success;
    private String message;
    private T data;
    private ApiError error;
    private final long timestamp;

    @Override
    public String toString() {
        try {
            return new ObjectMapper().writeValueAsString(this);
        } catch (JsonProcessingException e) {
            return "{\"error\": \"Failed to serialize ApiResponse\"}";
        }
    }

    // ─── Private constructor → dùng static factory ───────────────────────
    private ApiResponse() {
        this.timestamp = System.currentTimeMillis();
    }

    // ─── SUCCESS ──────────────────────────────────────────────────────────
    public static <T> ApiResponse<T> data(T data) {
        ApiResponse<T> res = new ApiResponse<>();
        res.success = true;
        res.message = "SUCCESS";
        res.data = data;
        return res;
    }

    public static <T> ApiResponse<T> success(String message, T data) {
        ApiResponse<T> res = new ApiResponse<>();
        res.success = true;
        res.message = message;
        res.data = data;
        return res;
    }

    public static ApiResponse<Void> success(String message) {
        ApiResponse<Void> res = new ApiResponse<>();
        res.success = true;
        res.message = message;
        return res;
    }

    // ─── FAILURE ──────────────────────────────────────────────────────────
    public static <T> ApiResponse<T> failure(String errorCode, String message) {
        ApiResponse<T> res = new ApiResponse<>();
        res.success = false;
        res.message = "ERROR";
        res.error = ApiError.of(errorCode, message);
        return res;
    }

    public static <T> ApiResponse<T> failure(ApiError error) {
        ApiResponse<T> res = new ApiResponse<>();
        res.success = false;
        res.message = "ERROR";
        res.error = error;
        return res;
    }

    // ─── Getters ──────────────────────────────────────────────────────────
    public boolean isSuccess()    { return success; }
    public String getMessage()    { return message; }
    public T getData()            { return data; }
    public ApiError getError()    { return error; }
    public long getTimestamp()    { return timestamp; }

    @Getter
    @NoArgsConstructor
    public static class ApiError {
        private String code; // ERROR_CODE_ENUM dạng SNAKE_UPPER
        private String message;  // Human-readable
        private Map<String, String> details; // // field-level validation errors (optional)

        public static ApiError of(String code, String message) {
            ApiError e = new ApiError();
            e.code = code;
            e.message = message;
            return e;
        }

        public static ApiError of(String code, String message, Map<String, String> details) {
            ApiError e = of(code, message);
            e.details = details;
            return e;
        }
    }
}
