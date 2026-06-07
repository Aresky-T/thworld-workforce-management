package com.thworld.common_service.controller;

import com.thworld.common_service.sse.event.CustomSseEvent;
import com.thworld.common_service.sse.registry.ReactiveSseEmitterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/sse")
@RequiredArgsConstructor
public class ServerSendEventController {
    private final ReactiveSseEmitterRegistry sseRegistry;

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<CustomSseEvent>> connectStream() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Unauthorized SSE connection");
        }

        String userId = authentication.getName();
        String sessionId = UUID.randomUUID().toString();
        log.info("📥 User [{}] connecting to SSE stream (Session: {})", userId, sessionId);
        return sseRegistry.subscribe(userId, sessionId);
    }
}
