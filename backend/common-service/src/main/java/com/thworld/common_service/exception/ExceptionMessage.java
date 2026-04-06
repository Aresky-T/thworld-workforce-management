package com.thworld.common_service.exception;

import lombok.Data;
import org.springframework.http.HttpStatus;

@Data
public class ExceptionMessage {
    private String error;
    private String message;
    private Integer status;

    public ExceptionMessage(String message) {
        this.error = HttpStatus.BAD_REQUEST.getReasonPhrase();
        this.status = HttpStatus.BAD_REQUEST.value();
        this.message = message;
    }

    public ExceptionMessage(String error, String message, Integer status) {
        this.error = error;
        this.message = message;
        this.status = status;
    }
}
