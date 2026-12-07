package com.thworld.scheduling_service.sse.emitter;

import com.thworld.scheduling_service.sse.event.CustomSseEvent;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
public class ReactiveSseEmitter implements ReactiveSseEmitterOperations {
    // private static final int MAX_BUFFER_SIZE = 256;
    private static final Duration HEARTBEAT_INTERVAL = Duration.ofSeconds(30);
    private final AtomicBoolean completed = new AtomicBoolean(false);

    @Getter
    private final Sinks.Many<CustomSseEvent> sink;
    @Getter
    private final String sessionId;
    @Getter
    private final LocalDateTime createdAt;
    @Getter
    private final String groupCode;


    public ReactiveSseEmitter(String sessionId) {
        this.sessionId = sessionId;
        this.createdAt = LocalDateTime.now();
        this.sink = Sinks.many().multicast().directBestEffort();
        this.groupCode = null;
        log.debug("[SSE Emitter] Created emitter for session [{}]", sessionId);
    }

    public ReactiveSseEmitter(String sessionId, String groupCode) {
        this.sessionId = sessionId;
        this.createdAt = LocalDateTime.now();
        this.sink = Sinks.many().multicast().directBestEffort();
        this.groupCode = groupCode;
        log.debug("[SSE Emitter] Created emitter for session [{}] and group [{}]", sessionId, groupCode);
    }

    @Override
    public Mono<Boolean> sendEvent(CustomSseEvent event) {
        if (completed.get()) {
            log.warn("[SSE Emitter] Attempt to send event to completed emitter: {}", sessionId);
            return Mono.just(false);
        }

        return Mono.fromCallable(() -> {
            Sinks.EmitResult result = sink.tryEmitNext(event);
            if (result.isFailure()) {
                log.info("[SSE Emitter] Failed to emit event for session {}: {}", sessionId, result);
                return false;
            }

            log.info("[SSE Emitter] Successfully emitted event for session {}", sessionId);
            return true;
        }).onErrorResume(throwable -> {
            log.error("[SSE Emitter] Error sending event for session {}: {}", sessionId, throwable.getMessage(), throwable);
            return Mono.just(false);
        });
    }

    @Override
    public Flux<CustomSseEvent> outbound() {
        if (sink == null) {
            log.debug("[SSE Emitter] No outbound sink for emitter");
            return Flux.empty();
        }

        return Flux.merge(sink.asFlux(), createHeartbeatFlux())
                .doOnSubscribe(sub -> log.info("[SSE Emitter] Client subscribed: {}", sessionId))
                .doOnCancel(() -> {
                    log.info("[SSE Emitter] Client unsubscribed: {}", sessionId);
                    complete();
                })
                .doOnComplete(() -> {
                    log.info("[SSE Emitter] Successfully outbound sink");
                    complete();
                })
                .doOnError(error -> {
                    log.error("[SSE Emitter] Error in outbound flux for session", error);
                    complete();
                })
                .doOnComplete(() -> {
                    log.debug("[SSE Emitter] Outbound flux completed");
                    complete();
                });
    }

    public void complete() {
        if (completed.compareAndSet(false, true)) {
            sink.tryEmitComplete();
            log.info("[SSE Emitter] Completed emitter for session {}", sessionId);
        }
    }

    public boolean isActive() {
        return !completed.get() && sink.currentSubscriberCount() > 0;
    }

    public int getSubscriberCount() {
        return sink.currentSubscriberCount();
    }

    private Flux<CustomSseEvent> createHeartbeatFlux() {
        return Flux.interval(HEARTBEAT_INTERVAL)
                .map(tick -> CustomSseEvent.heartbeat())
                .doOnNext(event -> log.trace("[SSE Emitter] Sending heartbeat for session: {}", sessionId));
    }
}
