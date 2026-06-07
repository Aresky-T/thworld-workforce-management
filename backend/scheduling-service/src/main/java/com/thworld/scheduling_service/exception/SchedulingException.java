package com.thworld.scheduling_service.exception;

public class SchedulingException extends RuntimeException {
    private String code;

    public SchedulingException(String message) {
        super(message);
    }

    public SchedulingException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
