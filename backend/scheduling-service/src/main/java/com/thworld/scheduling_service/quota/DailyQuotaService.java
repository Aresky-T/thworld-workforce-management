package com.thworld.scheduling_service.quota;

import com.thworld.scheduling_service.exception.SchedulingException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Collections;

@Slf4j
@Service
@RequiredArgsConstructor
public class DailyQuotaService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    /**
     * Redis Lua Script đảm bảo INCR và EXPIRE thực thi nguyên tử 100%.
     * Nếu key mới tạo (current == 1) hoặc key bị mất TTL (TTL == -1), thiết lập EXPIRE ngay lập tức.
     */
    private static final DefaultRedisScript<Long> CONSUME_QUOTA_SCRIPT;

    /* Chạy 1 lần duy nhất khi class được nạp vào bộ nhớ của JVM */
    static {
        CONSUME_QUOTA_SCRIPT = new DefaultRedisScript<>();
        CONSUME_QUOTA_SCRIPT.setScriptText(
                "local current = redis.call('INCR', KEYS[1]) " +
                "if current == 1 or redis.call('TTL', KEYS[1]) == -1 then " +
                "    redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) " +
                "end " +
                "return current"
        );
        CONSUME_QUOTA_SCRIPT.setResultType(Long.class);
    }

    private final StringRedisTemplate redisTemplate;

    /**
     * Bước Pre-check (chỉ đọc, không tăng biến đếm):
     */
    public void checkQuotaAvailable(String action, String userKey, int limitPerDay) {
        LocalDate today = LocalDate.now(ZONE);
        String key = buildKey(action, userKey, today);
        try {
            String rawValue = redisTemplate.opsForValue().get(key);
            if (rawValue != null) {
                long used = Long.parseLong(rawValue);
                if (used >= limitPerDay) {
                    throwQuotaExceeded(limitPerDay, today);
                }
            }
        } catch (NumberFormatException ex) {
            log.warn("[DailyQuota] Invalid counter format in Redis for key={}", key);
        } catch (DataAccessException ex) {
            log.warn("[DailyQuota] Redis unavailable during pre-check, failing open for key={}: {}", key, ex.getMessage());
        }
    }

    /**
     * Tăng bộ đếm nguyên tử bằng Lua Script và ném 429 nếu vượt quota trong ngày.
     * Thiết kế Fail-Open: nếu Redis gặp sự cố kết nối, ghi log cảnh báo và cho phép đi tiếp.
     */
    public void consume(String action, String userKey, int limitPerDay) {
        LocalDate today = LocalDate.now(ZONE);
        String key = buildKey(action, userKey, today);
        long secondsUntilMidnight = getSecondsUntilMidnight(today);
        long ttlSeconds = secondsUntilMidnight + 300L; // Cộng thêm 5 phút đệm qua nửa đêm

        Long used;
        try {
            used = redisTemplate.execute(
                    CONSUME_QUOTA_SCRIPT,
                    Collections.singletonList(key),
                    String.valueOf(ttlSeconds)
            );
        } catch (DataAccessException ex) {
            log.warn("[DailyQuota] Redis unavailable during consume, failing open for key={}: {}", key, ex.getMessage());
            return;
        }

        if (used != null && used > limitPerDay) {
            throwQuotaExceeded(limitPerDay, today);
        }
    }

    private String buildKey(String action, String userKey, LocalDate date) {
        return String.format("quota:%s:%s:%s", action, userKey, date);
    }

    private long getSecondsUntilMidnight(LocalDate today) {
        ZonedDateTime now = ZonedDateTime.now(ZONE);
        ZonedDateTime midnight = today.plusDays(1).atStartOfDay(ZONE);
        return Math.max(1L, Duration.between(now, midnight).getSeconds());
    }

    private void throwQuotaExceeded(int limitPerDay, LocalDate today) {
        long retryAfterSeconds = getSecondsUntilMidnight(today);
        throw new SchedulingException(
                HttpStatus.TOO_MANY_REQUESTS,
                "DAILY_QUOTA_EXCEEDED",
                "Bạn đã dùng hết %d lượt tạo lịch tự động hôm nay.".formatted(limitPerDay),
                retryAfterSeconds
        );
    }
}
