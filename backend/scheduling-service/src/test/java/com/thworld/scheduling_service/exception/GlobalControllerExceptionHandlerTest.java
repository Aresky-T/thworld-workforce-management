package com.thworld.scheduling_service.exception;

import com.thworld.scheduling_service.dto.ApiResponse;
import com.thworld.scheduling_service.idempotency.exception.IdempotencyException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.*;

class GlobalControllerExceptionHandlerTest {

    private final GlobalControllerExceptionHandler handler = new GlobalControllerExceptionHandler();

    @Test
    @DisplayName("handlingSchedulingException - uses dynamic Retry-After for DAILY_QUOTA_EXCEEDED")
    void handlingSchedulingException_shouldUseDynamicRetryAfter_forDailyQuota() {
        SchedulingException ex = new SchedulingException(
                HttpStatus.TOO_MANY_REQUESTS,
                "DAILY_QUOTA_EXCEEDED",
                "Quota exceeded",
                14500L
        );

        ResponseEntity<ApiResponse<Void>> response = handler.handlingSchedulingException(ex);

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals("14500", response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
    }

    @Test
    @DisplayName("handlingSchedulingException - uses 30s Retry-After for SOLVER_QUEUE_FULL")
    void handlingSchedulingException_shouldUse30sRetryAfter_forSolverQueueFull() {
        SchedulingException ex = new SchedulingException(
                HttpStatus.TOO_MANY_REQUESTS,
                "SOLVER_QUEUE_FULL",
                "Queue full",
                30L
        );

        ResponseEntity<ApiResponse<Void>> response = handler.handlingSchedulingException(ex);

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals("30", response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
    }

    @Test
    @DisplayName("handleIdempotencyException - preserves exact HttpStatus from exception (400, 409, 422, 503)")
    void handleIdempotencyException_shouldPreserveExceptionStatus() {
        ResponseEntity<ApiResponse<Object>> badRequest = handler.handleIdempotencyException(
                new IdempotencyException("Missing required 'Idempotency-Key' header")
        );
        ResponseEntity<ApiResponse<Object>> conflict = handler.handleIdempotencyException(
                new IdempotencyException("Request is currently being processed", HttpStatus.CONFLICT)
        );
        ResponseEntity<ApiResponse<Object>> unprocessable = handler.handleIdempotencyException(
                new IdempotencyException("Different request payload", HttpStatus.UNPROCESSABLE_ENTITY)
        );
        ResponseEntity<ApiResponse<Object>> unavailable = handler.handleIdempotencyException(
                new IdempotencyException("Service unavailable", HttpStatus.SERVICE_UNAVAILABLE)
        );

        assertEquals(HttpStatus.BAD_REQUEST, badRequest.getStatusCode());
        assertEquals(HttpStatus.CONFLICT, conflict.getStatusCode());
        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, unprocessable.getStatusCode());
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, unavailable.getStatusCode());
    }
}
