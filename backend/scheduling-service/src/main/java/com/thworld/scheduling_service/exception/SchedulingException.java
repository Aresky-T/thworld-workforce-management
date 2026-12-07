package com.thworld.scheduling_service.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class SchedulingException extends RuntimeException {
    private final String code;
    private final HttpStatus status;
    private final Long retryAfterSeconds;

    public SchedulingException(String message) {
        this(HttpStatus.BAD_REQUEST, "BAD_REQUEST", message, null);
    }

    public SchedulingException(String code, String message) {
        this(HttpStatus.BAD_REQUEST, code, message, null);
    }

    public SchedulingException(HttpStatus status, String code, String message) {
        this(status, code, message, null);
    }

    public SchedulingException(HttpStatus status, String code, String message, Long retryAfterSeconds) {
        super(message);
        this.status = status;
        this.code = code;
        this.retryAfterSeconds = retryAfterSeconds;
    }
}
