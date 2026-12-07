package com.thworld.common_service.controller;

import com.thworld.common_service.security.SecurityUser;
import com.thworld.common_service.sse.event.CustomSseEvent;
import com.thworld.common_service.sse.registry.ReactiveSseEmitterRegistry;
import com.thworld.common_service.utils.GeneralResources;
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
            log.warn("📥 Un Authorized User to connecting SSE stream!");
            throw new AccessDeniedException("Unauthorized SSE connection");
        }

        SecurityUser user = (SecurityUser) authentication.getPrincipal();
        if (user == null) {
            log.warn("📥 No auth user to connecting SSE stream!");
            throw new AccessDeniedException("No auth user to connecting SSE stream!");
        }
        String userId = user.getId().toString();
        String sessionId = UUID.randomUUID().toString();
        String role = GeneralResources.getUserRoleFromAuthentication(authentication);
        log.info("📥 User [{}] with role [{}] connecting to SSE stream (Session: {})", userId, role, sessionId);
        return sseRegistry.subscribe(userId, sessionId, role);
    }
}
