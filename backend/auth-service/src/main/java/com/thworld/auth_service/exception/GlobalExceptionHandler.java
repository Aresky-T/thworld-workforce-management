package com.thworld.auth_service.exception;

import com.thworld.auth_service.dto.auth.ApiResponse;
import jakarta.validation.ValidationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.convert.ConverterNotFoundException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.BadSqlGrammarException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(AuthException.class)
    private ResponseEntity<ApiResponse<Void>> handleCommonException(AuthException ex) {
        log.error("Auth exception: {}", ex.getMessage());
        HttpStatus status = ex.getStatus();
        if (status == null) {
            return ResponseEntity.badRequest().body(ApiResponse.failure("BAD_REQUEST", ex.getMessage()));
        }
        return ResponseEntity.status(status).body(ApiResponse.failure("BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(BadCredentialsException.class)
    private ResponseEntity<ApiResponse<Void>> handleBadCredentialsException(BadCredentialsException ex) {
        log.error("BadCredentialsException: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.failure("UNAUTHORIZED", ex.getMessage()));
    }

    @ExceptionHandler(BadSqlGrammarException.class)
    public ResponseEntity<ApiResponse<Void>> handlingBadSqlGrammarException(BadSqlGrammarException ex) {
        log.error("BadSqlGrammarException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(
                ApiResponse.failure("DATABASE_ERROR", ex.getMessage()));
    }

    @ExceptionHandler(DataAccessResourceFailureException.class)
    public ResponseEntity<ApiResponse<Void>> handlingDataAccessResourceFailureException(
            DataAccessResourceFailureException ex) {
        log.error("DataAccessResourceFailureException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(
                ApiResponse.failure("DATABASE_ERROR", ex.getMessage()));
    }

    @ExceptionHandler(ClassCastException.class)
    public ResponseEntity<ApiResponse<Void>> handlingClassCastException(ClassCastException ex) {
        log.error("ClassCastException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(
                ApiResponse.failure("INTERNAL_ERROR", ex.getMessage()));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<ApiResponse<Void>> handlingDuplicateKeyException(DuplicateKeyException ex) {
        log.error("DuplicateKeyException: {}", ex.getMessage());
        return ResponseEntity.status(500).body(
                ApiResponse.failure("DUPLICATE_KEY", ex.getMessage()));
    }

    @ExceptionHandler(ConverterNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handlingConverterNotFoundException(ConverterNotFoundException ex) {
        log.error("ConverterNotFoundException: {}", ex.getMessage());
        return ResponseEntity.status(500).body(
                ApiResponse.failure("CONVERSION_ERROR", ex.getMessage()));
    }

    @ExceptionHandler(DateTimeParseException.class)
    public ResponseEntity<ApiResponse<Void>> handlingDateTimeParseException(DateTimeParseException ex) {
        log.error("DateTimeParseException: {}", ex.getMessage());
        return ResponseEntity.status(500).body(
                ApiResponse.failure("INVALID_DATE_FORMAT", ex.getMessage()));
    }

    @ExceptionHandler(ValidationException.class)
    public ResponseEntity<ApiResponse<Void>> handlingValidationException(ValidationException ex) {
        log.error("ValidationException: {}", ex.getMessage());
        return ResponseEntity.badRequest().body(ApiResponse.failure("VALIDATION_ERROR", ex.getLocalizedMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handlingValidationException(MethodArgumentNotValidException ex) {
        log.error("MethodArgumentNotValidException: {}", ex.getMessage());
        Map<String, String> details = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                details.put(error.getField(), error.getDefaultMessage()));
        return ResponseEntity.badRequest().body(
                ApiResponse.failure(ApiResponse.ApiError.of("VALIDATION_ERROR", "Validation failed", details)));
    }
}
