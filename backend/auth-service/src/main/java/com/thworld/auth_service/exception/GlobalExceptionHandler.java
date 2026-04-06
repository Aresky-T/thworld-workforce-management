package com.thworld.auth_service.exception;

import com.thworld.auth_service.dto.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    private ResponseEntity<ApiResponse<Void>> handleCommonException(RuntimeException ex) {
        log.error("Runtime exception: {}", ex.getMessage());
        return ResponseEntity.badRequest().body(ApiResponse.failure("BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(AuthException.class)
    private ResponseEntity<ApiResponse<Void>> handleCommonException(AuthException ex) {
        log.error("Auth exception: {}", ex.getMessage());
        MessageResponse message = new MessageResponse(ex.getMessage());
        HttpStatus status = ex.getStatus();
        if (status == null) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("BAD_REQUEST", ex.getMessage()));
        }
        return ResponseEntity.status(status).body(ApiResponse.failure("BAD_REQUEST", ex.getMessage()));
    }
}
