package com.thworld.scheduling_service.sse.emitter;

import com.thworld.scheduling_service.sse.event.CustomSseEvent;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface ReactiveSseEmitterOperations {
    Mono<Boolean> sendEvent(CustomSseEvent event);
    Flux<CustomSseEvent> outbound();
}
