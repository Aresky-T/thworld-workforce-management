package com.thworld.scheduling_service.controller;

import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.security.SecurityUser;
import com.thworld.scheduling_service.sse.event.CustomSseEvent;
import com.thworld.scheduling_service.sse.registry.ReactiveSseEmitterRegistry;
import com.thworld.scheduling_service.utils.GeneralResources;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/schedules/sse")
@RequiredArgsConstructor
public class ServerSendEventController {
    private final ReactiveSseEmitterRegistry sseRegistry;
    private final GeneralResources generalResources;

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<Flux<ServerSentEvent<CustomSseEvent>>> connectStream() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            log.warn("📥 Un Authorized User to connecting SSE stream!");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        SecurityUser user = (SecurityUser) authentication.getPrincipal();
        if (user == null) {
            log.warn("📥 No auth user to connecting SSE stream!");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            var staff = generalResources.getStaffFromUserId(user.getId());
            String sessionId = UUID.randomUUID().toString();
            log.debug("📥 Staff [{}] connecting to scheduling-service SSE stream (Session: {})", staff.getId().getValue(), sessionId);
            Flux<ServerSentEvent<CustomSseEvent>> stream = sseRegistry.subscribe(staff.getId().getValue(), sessionId);
            return ResponseEntity.ok(stream);
        } catch (SchedulingException e) {
            log.warn("📥 Staff info not found for user [{}], rejecting SSE connection.", user.getId());
            return ResponseEntity.noContent().build();
        }
    }
}


