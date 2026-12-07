package com.thworld.scheduling_service.idempotency.aspect;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.thworld.scheduling_service.idempotency.annotation.Idempotent;
import com.thworld.scheduling_service.idempotency.exception.IdempotencyException;
import com.thworld.scheduling_service.idempotency.model.IdempotencyRecord;
import com.thworld.scheduling_service.idempotency.model.PayloadArgument;
import com.thworld.scheduling_service.security.SecurityResources;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.ValidationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.Principal;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;

@Aspect
@Slf4j
@Component
@RequiredArgsConstructor
public class IdempotencyAspect {
    private static final String IDEMPOTENCY_HEADER = "Idempotency-Key";
    private static final String REDIS_PREFIX = "idempotency:";
    private static final String STATUS_PROCESSING = "PROCESSING";
    private static final Pattern VALID_IDEMPOTENCY_KEY_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{1,128}$");

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final SecurityResources securityResources;

    @Around("@annotation(idempotent)")
    public Object processIdempotency(ProceedingJoinPoint joinPoint, Idempotent idempotent) throws Throwable {
        HttpServletRequest request = getHttpRequest();
        if (request == null) {
            return joinPoint.proceed();
        }

        String idempotencyKey = request.getHeader(IDEMPOTENCY_HEADER);
        if (!StringUtils.hasText(idempotencyKey)) {
            throw new IdempotencyException("Missing required '" + IDEMPOTENCY_HEADER + "' header");
        }
        String trimmedKey = idempotencyKey.trim();
        if (!VALID_IDEMPOTENCY_KEY_PATTERN.matcher(trimmedKey).matches()) {
            throw new IdempotencyException(
                    "Invalid '" + IDEMPOTENCY_HEADER + "' format. Allowed: 1-128 alphanumeric, '-', '_' characters.",
                    HttpStatus.BAD_REQUEST
            );
        }

        // 1. Phân vùng theo userId, Method, URI (Key scoping)
        UUID userId = securityResources.getCurrentUserId();
        String method = request.getMethod();
        String uri = request.getRequestURI();
        String redisKey = String.format("%s:%s:%s:%s:%s", REDIS_PREFIX, userId.toString(), method, uri, trimmedKey);

        // 2. Tính toán SHA-256 Payload Hash
        String payloadHash = idempotent.checkPayloadHash() ? computePayloadHash(joinPoint) : "";
        Duration lockDuration = Duration.ofSeconds(idempotent.lockTimeoutSeconds());
        Duration resultDuration = Duration.ofMillis(idempotent.timeUnit().toMillis(idempotent.timeout()));

        // 3. Thử chiếm khóa (SETNX) ở trạng thái PROCESSING
        try {
            IdempotencyRecord initialRecord = IdempotencyRecord.builder()
                    .status(IdempotencyRecord.Status.PROCESSING)
                    .requestHash(payloadHash)
                    .createdAt(System.currentTimeMillis())
                    .build();

            // Cached idempotency data vào redis với key
            // => key chưa tồn tại => cache thành công với trạng thái PROCESSING, trả về true
            // => key đã tồn tại => không cache, trả về false
            Boolean success = redisTemplate.opsForValue()
                    .setIfAbsent(redisKey, objectMapper.writeValueAsString(initialRecord), lockDuration);

            // Key đã tồn tại (success = false) -> Kiểm tra trạng thái
            if (Boolean.FALSE.equals(success)) {
                return handleExistingIdempotencyRecord(joinPoint, redisKey, idempotencyKey, payloadHash, idempotent);
            }
        } catch (IdempotencyException e) {
            throw e;
        } catch (Exception e) {
            if (idempotent.failOpen()) {
                log.warn("Redis error during idempotency check for key {}. Proceeding with fail-open strategy: {}", idempotencyKey, e.getMessage());
            } else {
                throw new IdempotencyException("Idempotency service is currently unavailable", HttpStatus.SERVICE_UNAVAILABLE);
            }
        }

        // 4. Thực thi method nghiệp vụ
        Object result;
        try {
            result = joinPoint.proceed();
        } catch (Throwable ex) {
            handleExecutionException(redisKey, ex);
            throw ex;
        }

        // 5. Lưu kết quả thành công vào Redis với Result Cache TTL
        try {
            saveSuccessResponse(redisKey, result, payloadHash, resultDuration);
        } catch (Exception ex) {
            log.error("Failed to cache successful idempotency response for key {}: {}", redisKey, ex.getMessage());
        }

        return result;
    }

    private Object handleExistingIdempotencyRecord(
            ProceedingJoinPoint joinPoint,
            String redisKey,
            String idempotencyKey,
            String requestHash,
            Idempotent idempotent
    ) throws Throwable {
        String storedValue = redisTemplate.opsForValue().get(redisKey);
        if (!StringUtils.hasText(storedValue)) {
            // Khóa vừa hết hạn ngay tại thời điểm đọc -> Coi như request mới
            return joinPoint.proceed();
        }

        // Check trùng lặp Idempotency-Key ở 2 request khác nhau
        IdempotencyRecord record = objectMapper.readValue(storedValue, IdempotencyRecord.class);
        if (idempotent.checkPayloadHash()
                && StringUtils.hasText(record.getRequestHash())
                && !record.getRequestHash().equals(requestHash)) {
            throw new IdempotencyException(
                    "Idempotency-Key '" + idempotencyKey + "' was previously used with a different request payload",
                    HttpStatus.UNPROCESSABLE_ENTITY
            );
        }

        switch (record.getStatus()) {
            case PROCESSING -> {
                throw new IdempotencyException("Request is currently being processed. Please wait.", HttpStatus.CONFLICT);
            }
            case FAILED -> {
                throw new IdempotencyException("Previous request with this key failed and cannot be retried immediately", HttpStatus.CONFLICT);
            }
            case COMPLETED -> {
                log.info("Idempotency cache hit: Returning cached response for key: {}", idempotencyKey);
                return rebuildResponse(joinPoint, record);
            }
        }

        return joinPoint.proceed();
    }

    private Object rebuildResponse(ProceedingJoinPoint joinPoint, IdempotencyRecord record) throws Exception {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Class<?> returnType = signature.getReturnType();
        HttpStatus status = HttpStatus.resolve(record.getStatusCode());
        if (status == null) status = HttpStatus.OK;

        HttpHeaders headers = new HttpHeaders();
        if (record.getHeaders() != null) {
            record.getHeaders().forEach(headers::add);
        }

        if (record.getResponseBodyJson() == null) {
            if (ResponseEntity.class.isAssignableFrom(returnType)) {
                return new ResponseEntity<>(null, headers, status);
            }
            return null;
        }

        JsonNode bodyJsonNode = objectMapper.readTree(record.getResponseBodyJson());
        if (ResponseEntity.class.isAssignableFrom(returnType)) {
            return new ResponseEntity<>(bodyJsonNode, headers, status);
        }

        return objectMapper.treeToValue(bodyJsonNode, returnType);
    }

    private void saveSuccessResponse(String redisKey, Object result, String requestHash, Duration resultDuration) throws Exception {
        Map<String, String> responseHeaders = new HashMap<>();
        String bodyJson = null;
        int statusCode = HttpStatus.OK.value();

        if (result instanceof ResponseEntity<?> responseEntity) {
            statusCode = responseEntity.getStatusCode().value();
            responseEntity.getHeaders().forEach((k, v) -> {
                if (!v.isEmpty()) {
                    responseHeaders.put(k, v.getFirst());
                }
            });
            if (responseEntity.getBody() != null) {
                bodyJson = objectMapper.writeValueAsString(responseEntity.getBody());
            }
        } else {
            bodyJson = objectMapper.writeValueAsString(result);
        }

        IdempotencyRecord completedRecord = IdempotencyRecord.builder()
                .status(IdempotencyRecord.Status.COMPLETED)
                .requestHash(requestHash)
                .createdAt(System.currentTimeMillis())
                .statusCode(statusCode)
                .headers(responseHeaders)
                .responseBodyJson(bodyJson)
                .build();

        redisTemplate.opsForValue().set(redisKey, objectMapper.writeValueAsString(completedRecord), resultDuration);
    }

    private void handleExecutionException(String redisKey, Throwable ex) {
        try {
            if (isDeterministicClientError(ex)) {
                redisTemplate.delete(redisKey);
                log.debug("Deleted idempotency key {} due to client-side error: {}", redisKey, ex.getMessage());
            } else {
                IdempotencyRecord failedRecord = IdempotencyRecord.builder()
                        .status(IdempotencyRecord.Status.FAILED)
                        .createdAt(System.currentTimeMillis())
                        .build();
                redisTemplate.opsForValue().set(redisKey, objectMapper.writeValueAsString(failedRecord), Duration.ofSeconds(60));
                log.warn("Marked idempotency key {} as FAILED (TTL 60s) due to system error: {}", redisKey, ex.getMessage());
            }
        } catch (Exception redisEx) {
            log.error("Failed to update idempotency status in Redis during exception handling", redisEx);
        }
    }

    /**
     * Hash danh sách các argument của method gốc thành chuỗi SHA-256
     * */
    private String computePayloadHash(ProceedingJoinPoint joinPoint) {
        try {
            Object[] args = joinPoint.getArgs();
            MethodSignature signature = (MethodSignature) joinPoint.getSignature();
            Class<?>[] parameterTypes = signature.getMethod().getParameterTypes();
            List<PayloadArgument> payloadArgs = new ArrayList<>();

            for (int i = 0; i < args.length; i++) {
                Class<?> paramType = parameterTypes[i];
                if (isInfrastructureParameter(paramType)) continue;
                payloadArgs.add(new PayloadArgument(i, paramType.getName(), args[i]));
            }

            byte[] payloadBytes = objectMapper.writeValueAsBytes(payloadArgs);
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(payloadBytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IdempotencyException("SHA-256 algorithm is not available");
        } catch (JsonProcessingException e) {
            throw new IdempotencyException("Failed to serialize idempotency payload");
        }
    }

    private boolean isInfrastructureParameter(Class<?> paramType) {
        return HttpServletRequest.class.isAssignableFrom(paramType)
                || HttpServletResponse.class.isAssignableFrom(paramType)
                || Authentication.class.isAssignableFrom(paramType)
                || HttpSession.class.isAssignableFrom(paramType)
                || Principal.class.isAssignableFrom(paramType)
                || BindingResult.class.isAssignableFrom(paramType);
    }

    private boolean isDeterministicClientError(Throwable ex) {
        return ex instanceof MethodArgumentNotValidException
                || ex instanceof ValidationException
                || ex instanceof IllegalArgumentException
                || ex instanceof EntityNotFoundException
                || (ex instanceof ResponseStatusException rse && rse.getStatusCode().is4xxClientError());
    }

    private HttpServletRequest getHttpRequest() {
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        return attributes != null ? attributes.getRequest() : null;
    }
}
