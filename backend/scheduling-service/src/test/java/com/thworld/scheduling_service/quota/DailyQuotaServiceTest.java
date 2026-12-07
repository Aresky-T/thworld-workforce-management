package com.thworld.scheduling_service.quota;

import com.thworld.scheduling_service.exception.SchedulingException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DailyQuotaServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @InjectMocks
    private DailyQuotaService dailyQuotaService;

    @Test
    @DisplayName("checkQuotaAvailable - allows when usage is below limit")
    void checkQuotaAvailable_shouldPass_whenBelowLimit() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get(anyString())).thenReturn("4");

        assertDoesNotThrow(() -> dailyQuotaService.checkQuotaAvailable("auto-schedule", "staff-1", 5));
    }

    @Test
    @DisplayName("checkQuotaAvailable - throws 429 with dynamic retryAfterSeconds when limit reached")
    void checkQuotaAvailable_shouldThrow429_whenLimitReached() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get(anyString())).thenReturn("5");

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                dailyQuotaService.checkQuotaAvailable("auto-schedule", "staff-1", 5)
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertEquals("DAILY_QUOTA_EXCEEDED", ex.getCode());
        assertNotNull(ex.getRetryAfterSeconds());
        assertTrue(ex.getRetryAfterSeconds() >= 1L && ex.getRetryAfterSeconds() <= 86400L);
    }

    @Test
    @DisplayName("checkQuotaAvailable - fails open when Redis is unavailable")
    void checkQuotaAvailable_shouldFailOpen_whenRedisThrows() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get(anyString())).thenThrow(new QueryTimeoutException("Redis down"));

        assertDoesNotThrow(() -> dailyQuotaService.checkQuotaAvailable("auto-schedule", "staff-1", 5));
    }

    @Test
    @DisplayName("consume - executes atomic Lua script and passes within limit")
    @SuppressWarnings("unchecked")
    void consume_shouldPass_whenWithinLimit() {
        when(redisTemplate.execute(any(RedisScript.class), anyList(), anyString())).thenReturn(3L);

        assertDoesNotThrow(() -> dailyQuotaService.consume("auto-schedule", "staff-1", 5));

        verify(redisTemplate, times(1)).execute(any(RedisScript.class), anyList(), anyString());
    }

    @Test
    @DisplayName("consume - throws 429 DAILY_QUOTA_EXCEEDED with dynamic retryAfter when Lua returns > limit")
    @SuppressWarnings("unchecked")
    void consume_shouldThrow429_whenOverLimit() {
        when(redisTemplate.execute(any(RedisScript.class), anyList(), anyString())).thenReturn(6L);

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                dailyQuotaService.consume("auto-schedule", "staff-1", 5)
        );

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertEquals("DAILY_QUOTA_EXCEEDED", ex.getCode());
        assertNotNull(ex.getRetryAfterSeconds());
        assertTrue(ex.getRetryAfterSeconds() >= 1L && ex.getRetryAfterSeconds() <= 86400L);
    }

    @Test
    @DisplayName("consume - fails open when Redis Lua execution fails")
    @SuppressWarnings("unchecked")
    void consume_shouldFailOpen_whenRedisUnavailable() {
        when(redisTemplate.execute(any(RedisScript.class), anyList(), anyString()))
                .thenThrow(new QueryTimeoutException("Redis timeout"));

        assertDoesNotThrow(() -> dailyQuotaService.consume("auto-schedule", "staff-1", 5));
    }
}
