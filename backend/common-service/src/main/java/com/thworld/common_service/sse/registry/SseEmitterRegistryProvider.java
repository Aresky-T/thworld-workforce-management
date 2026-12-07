package com.thworld.common_service.sse.registry;

import com.thworld.common_service.sse.SseEventType;
import com.thworld.common_service.sse.emitter.ReactiveSseEmitter;
import com.thworld.common_service.sse.event.CustomSseEvent;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Component
public class SseEmitterRegistryProvider implements ReactiveSseEmitterRegistry {
    private static final Duration CONNECTION_TIMEOUT = Duration.ofMinutes(30);
    private static final Duration RETRY_DURATION = Duration.ofSeconds(5);

    //private final Map<String, List<ReactiveSseEmitter>> emitters = new ConcurrentHashMap<>();
    private final Map<String, Deque<ReactiveSseEmitter>> emitters = new ConcurrentHashMap<>();
    private final AtomicInteger activeConnectionCount = new AtomicInteger(0);

    @Value("${sse.max-connections-per-user:5}")
    private int maxConnectionsPerUser;
    @Value("${sse.max-total-connections:2000}")
    private int maxTotalConnections;

    @PreDestroy
    public void destroy() {
        log.info("[SSE Registry] Shutting down, closing all active connections");
        emitters.values().forEach(list -> list.forEach(ReactiveSseEmitter::complete));
        emitters.clear();
        activeConnectionCount.set(0);
    }

    /* Cũ: chỉ dùng khi mỗi id map với 1 emitter*/
    /*@Override
    public Flux<ServerSentEvent<CustomSseEvent>> subscribe(String sessionId) {
        // Remove old emitter if exists (handle reconnection)
        ReactiveSseEmitter oldEmitter = emitters.remove(sessionId);
        if (oldEmitter != null) {
            log.info("[SSE Registry] Removing old emitter for reconnection: {}", sessionId);
            oldEmitter.complete();
        }

        // Create new emitter
        ReactiveSseEmitter emitter = new ReactiveSseEmitter(sessionId);
        emitters.put(sessionId, emitter);
        log.info("[SSE Registry] New subscription for session: {} (total: {})", sessionId, emitters.size());

        // Create welcome message
        CustomSseEvent welcomeEvent = CustomSseEvent.of(SseEventType.CONNECTION, "Connected successfully");

        return Flux.concat(
                        Flux.just(buildServerSentEvent(welcomeEvent)),
                        emitter.outbound().map(this::buildServerSentEvent)
                )
                .timeout(CONNECTION_TIMEOUT)
                .doOnError(error -> log.error("[SSE Registry] Error for session {}: {}", sessionId, error.getMessage()))
                .doFinally(signal -> {
                    log.info("[SSE Registry] Connection closed for session {}: {}", sessionId, signal);
                    cleanup(sessionId);
                });
    }*/

    @Override
    public Flux<ServerSentEvent<CustomSseEvent>> subscribe(String userId, String sessionId) {
        return subscribe(userId, sessionId, null);
    }

    @Override
    public Flux<ServerSentEvent<CustomSseEvent>> subscribe(String userId, String sessionId, String groupCode) {
        if (activeConnectionCount.get() >= maxTotalConnections) {
            log.warn("[SSE Registry] Global SSE limit ({}) reached, rejecting user [{}]", maxTotalConnections, userId);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "SSE server capacity reached");
        }

        ReactiveSseEmitter emitter = new ReactiveSseEmitter(sessionId, groupCode);
        Deque<ReactiveSseEmitter> userEmitters = emitters.computeIfAbsent(userId, k -> new ConcurrentLinkedDeque<>());
        synchronized (userEmitters) {
            while (userEmitters.size() >= maxConnectionsPerUser) {
                ReactiveSseEmitter oldest = userEmitters.pollFirst();
                if (oldest != null) {
                    activeConnectionCount.decrementAndGet();
                    oldest.complete();
                    log.info("[SSE Registry] Evicted oldest SSE session [{}] for user [{}] (limit={})",
                            oldest.getSessionId(), userId, maxConnectionsPerUser);
                }
            }
            userEmitters.addLast(emitter);
            activeConnectionCount.incrementAndGet();
        }
        // emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(emitter);
        log.info("[SSE Registry] User [{}] subscribed session [{}] with role [{}] (Total active connections: {})",
                userId, sessionId, groupCode, activeConnectionCount.get());
        return createSseConnection(emitter, userId, sessionId);
    }

    private Flux<ServerSentEvent<CustomSseEvent>> createSseConnection(ReactiveSseEmitter emitter, String userId, String sessionId) {
        return Flux.concat(
                        Flux.just(buildServerSentEvent(CustomSseEvent.of(SseEventType.CONNECTION, "Connected successfully"))),
                        emitter.outbound().map(this::buildServerSentEvent)
                )
                .timeout(CONNECTION_TIMEOUT)
                .doOnError(error -> log.error("[SSE Registry] Error for user [{}], session [{}]: {}", userId, sessionId, error.getMessage()))
                .doFinally(signal -> {
                    log.info("[SSE Registry] Connection closed for user [{}], session [{}]: Signal: {}", userId, sessionId, signal);
                    cleanup(userId, emitter);
                });
    }

    @Override
    public Mono<Void> unsubscribe(String userId, String sessionId) {
        return Mono.fromRunnable(() -> {
            Deque<ReactiveSseEmitter> deque = emitters.get(userId);
            if (deque != null) {
                synchronized (deque) {
                    deque.removeIf(emitter -> {
                        if (emitter.getSessionId().equals(sessionId)) {
                            activeConnectionCount.decrementAndGet();
                            emitter.complete();
                            return true;
                        };
                        return false;
                    });
                    if (deque.isEmpty()) {
                        emitters.remove(userId, deque);
                    }
                }
            }
        });
        /*return Mono.fromRunnable(() -> {
            List<ReactiveSseEmitter> list = emitters.get(userId);
            if (list != null) {
                list.removeIf(emitter -> {
                    if (emitter.getSessionId().equals(sessionId)) {
                        emitter.complete();
                        return true;
                    };
                    return false;
                });
                if (list.isEmpty()) {
                    emitters.remove(userId);
                }
            }
        });*/
    }

    @Override
    public Mono<List<ReactiveSseEmitter>> getEmitters(String userId) {
        /*List<ReactiveSseEmitter> list = emitters.get(userId);
        return Mono.just(list != null ? list : Collections.emptyList());*/
        Deque<ReactiveSseEmitter> deque = emitters.get(userId);
        return Mono.just(deque != null ? List.copyOf(deque) : Collections.emptyList());
    }

    @Override
    public int getActiveConnectionCount() {
        return activeConnectionCount.get();
    }

    /** Định kỳ dọn các connection chết hoặc quá timeout */
    @Scheduled(fixedRate = 300_000)
    public void cleanStaleConnections() {
        log.info("[SSE Registry] Starting cleanup stale connections");
        // int removed = 0;
        LocalDateTime cutoffTime = LocalDateTime.now().minus(CONNECTION_TIMEOUT);

        emitters.forEach((userId, deque) -> {
            synchronized (deque) {
                deque.removeIf(emitter -> {
                    if (!emitter.isActive() || emitter.getCreatedAt().isBefore(cutoffTime)) {
                        activeConnectionCount.decrementAndGet();
                        emitter.complete();
                        log.debug("[SSE Registry] Removed stale emitter for user [{}] session [{}]", userId, emitter.getSessionId());
                        return true;
                    }
                    return false;
                });
                if (deque.isEmpty()) {
                    emitters.remove(userId, deque);
                }
            }
            /*list.removeIf(emitter -> {
                if (!emitter.isActive() || emitter.getCreatedAt().isBefore(cutoffTime)) {
                    emitter.complete();
                    log.debug("[SSE Registry] Removed stale emitter for user [{}] session [{}]", userId, emitter.getSessionId());
                    return true;
                }
                return false;
            });
            if (list.isEmpty()) {
                emitters.remove(userId);
            }*/
        });
    }

    private ServerSentEvent<CustomSseEvent> buildServerSentEvent(CustomSseEvent event) {
        String eventId = Optional.ofNullable(event.getId()).orElse(UUID.randomUUID().toString());
        String eventType = Optional.ofNullable(event.getType()).orElse("notification");
        return ServerSentEvent.<CustomSseEvent>builder()
                .id(eventId)
                .event(eventType)
                .data(event)
                .retry(RETRY_DURATION)
                .build();
    }

    private void cleanup(String userId, ReactiveSseEmitter emitter) {
        Deque<ReactiveSseEmitter> deque = emitters.get(userId);
        if (deque != null) {
            synchronized (deque) {
                    if (deque.remove(emitter)) {
                        activeConnectionCount.decrementAndGet();
                    }
                    emitter.complete();
                    if (deque.isEmpty()) {
                        emitters.remove(userId, deque);
                    }
            }
        }
        /*List<ReactiveSseEmitter> list = emitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            emitter.complete();
            if (list.isEmpty()) {
                emitters.remove(userId);
            }
        }*/
    }
}
