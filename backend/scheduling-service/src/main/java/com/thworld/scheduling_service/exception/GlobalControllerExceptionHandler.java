package com.thworld.scheduling_service.exception;

import com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException;
import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.idempotency.exception.IdempotencyException;
import com.thworld.scheduling_service.utils.GeneralResources;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.ValidationException;
import lombok.extern.slf4j.Slf4j;
import org.apache.hc.core5.http.ContentType;
import org.springframework.core.convert.ConverterNotFoundException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotWritableException;
import org.springframework.jdbc.BadSqlGrammarException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.server.ResponseStatusException;

import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalControllerExceptionHandler {

    @ExceptionHandler(SchedulingException.class)
    public ResponseEntity<ApiResponse<Void>> handlingSchedulingException(SchedulingException ex) {
        log.error("SchedulingException [code={}, status={}]: {}", ex.getCode(), ex.getStatus(), ex.getMessage());
        String errorCode = GeneralResources.isNullOrEmpty(ex.getCode()) ? "BAD_REQUEST" : ex.getCode();
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(ex.getStatus());
        if (HttpStatus.TOO_MANY_REQUESTS.equals(ex.getStatus())) {
            long retryAfter = ex.getRetryAfterSeconds() != null ? ex.getRetryAfterSeconds() : 30L;
            builder.header(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfter));
        }
        return builder.body(ApiResponse.failure(errorCode, ex.getMessage()));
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

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handlingGenericException(Exception ex) {
        log.error("Unexpected exception: {}", ex.getMessage(), ex);
        return ResponseEntity.internalServerError().body(
                ApiResponse.failure("INTERNAL_ERROR", "An unexpected error occurred"));
    }

    @ExceptionHandler(UnrecognizedPropertyException.class)
    public ResponseEntity<ApiResponse<Void>> handlingUnrecognizedPropertyException(UnrecognizedPropertyException ex) {
        log.error("UnrecognizedPropertyException: {}", ex.getMessage());
        return ResponseEntity.badRequest().body(ApiResponse.failure(
                "UNRECOGNIZED_PROPERTY",
                "Unknown field: '" + ex.getPropertyName() + "' is not allowed"));
    }

    @ExceptionHandler(NullPointerException.class)
    public ResponseEntity<ApiResponse<Void>> handlingNullPointerException(NullPointerException ex) {
        log.error("NullPointerException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(ApiResponse.failure("NULL_POINTER", ex.getMessage()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiResponse<Void>> handlingResponseStatusException(ResponseStatusException ex) {
        log.error("ResponseStatusException: {}", ex.getMessage());
        HttpStatus status = (HttpStatus) ex.getStatusCode();
        return ResponseEntity.internalServerError().body(ApiResponse.failure(status.name(), ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handlingIllegalArgumentException(IllegalArgumentException ex) {
        log.error("IllegalArgumentException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(ApiResponse.failure("ILLEGAL_ARGUMENT", ex.getMessage()));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handlingHttpRequestMethodNotSupportedException(HttpRequestMethodNotSupportedException ex) {
        log.error("HttpRequestMethodNotSupportedException: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(ApiResponse.failure("HTTP_METHOD_NOT_ALLOWED", ex.getMessage()));
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handlingEntityNotFoundException(EntityNotFoundException ex) {
        log.error("EntityNotFoundException: {}", ex.getMessage());
        return ResponseEntity.internalServerError().body(ApiResponse.failure("ENTITY_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotWritableException.class)
    public ResponseEntity<ApiResponse<Void>> handlingHttpMessageNotWritableException(HttpMessageNotWritableException ex) {
        log.error("HttpMessageNotWritableException: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .contentType(MediaType.APPLICATION_JSON)
                .body(ApiResponse.failure("HTTP_MESSAGE_NOT_WRITABLE", ex.getMessage()));
    }

    @ExceptionHandler(AsyncRequestNotUsableException.class)
    public void handlingAsyncRequestNotUsableException(
            AsyncRequestNotUsableException ex, HttpServletRequest request, HttpServletResponse response
    ) {
        log.error("AsyncRequestNotUsableException: {}", ex.getMessage());
        String accept = request.getHeader("Accept");
        boolean isSse = accept != null && accept.contains(ContentType.TEXT_EVENT_STREAM.getMimeType());
        if (isSse) {
            log.debug("SSE client disconnected (normal): {}", ex.getMessage());
            return;
        }

        log.warn("Async request not usable (non-SSE)", ex);
    }

    @ExceptionHandler(IdempotencyException.class)
    public ResponseEntity<ApiResponse<Object>> handleIdempotencyException(IdempotencyException ex) {
        HttpStatus status = ex.getStatus() != null ? ex.getStatus() : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(status).body(ApiResponse.failure(status.toString(), ex.getMessage()));
    }

}
