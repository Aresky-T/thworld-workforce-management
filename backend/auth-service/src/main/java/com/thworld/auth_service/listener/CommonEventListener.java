package com.thworld.auth_service.listener;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.thworld.auth_service.service.session.UserSessionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class CommonEventListener {
    private final UserSessionService userSessionService;

    @EventListener(ApplicationReadyEvent.class)
    public void revokeAllActiveSession() {
        log.info("Revoking all active sessions...");
        Integer count = userSessionService.revokeAllActiveSessions();
        log.info("Revoked {} active sessions successfully!", count);
    }
}
