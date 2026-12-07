package com.thworld.scheduling_service.idempotency.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class IdempotencyException extends RuntimeException {
    private final HttpStatus status;

    public IdempotencyException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public IdempotencyException(String message) {
        this(message, HttpStatus.BAD_REQUEST);
    }
}
