package com.thworld.scheduling_service.sse.registry;

import com.thworld.scheduling_service.sse.emitter.ReactiveSseEmitter;
import com.thworld.scheduling_service.sse.event.CustomSseEvent;
import org.springframework.http.codec.ServerSentEvent;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Collection;
import java.util.List;

public interface ReactiveSseEmitterRegistry {
    Flux<ServerSentEvent<CustomSseEvent>> subscribe(String id, String sessionId);

    Flux<ServerSentEvent<CustomSseEvent>> subscribe(String id, String sessionId, String groupCode);

    Mono<Void> unsubscribe(String id, String sessionId);

    Mono<List<ReactiveSseEmitter>> getEmitters(String id);

    default Collection<ReactiveSseEmitter> getAllEmitters() {
        throw new UnsupportedOperationException("Not implemented yet.");
    }

    default int getActiveConnectionCount() {
        return 0;
    }
}
