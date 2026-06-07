package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.notification.*;
import com.thworld.common_service.entity.Notification;
import com.thworld.common_service.entity.NotificationDelivery;
import com.thworld.common_service.entity.NotificationPreference;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.enumerate.*;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.notification.renderer.NotificationTemplateRenderer;
import com.thworld.common_service.repository.*;
import com.thworld.common_service.service.user.UserGrpcService;
import com.thworld.common_service.sse.emitter.ReactiveSseEmitter;
import com.thworld.common_service.sse.event.CustomSseEvent;
import com.thworld.common_service.sse.registry.ReactiveSseEmitterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImp implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationTemplateRepository templateRepository;
    private final NotificationDeliveryRepository deliveryRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final NotificationTemplateRenderer templateRenderer;
    private final ReactiveSseEmitterRegistry sseRegistry;
    private final UserGrpcService userGrpcService;

    @Override
    @Transactional
    public void createNotifications(RedisNotificationMessage message) {
        log.info("Processing notification creation for template: {}", message.getTemplateCode());
        NotificationTemplate template = templateRepository.findByCode(message.getTemplateCode())
                .orElseThrow(() -> new CommonException("Notification template not found: " + message.getTemplateCode()));

        for (UUID userId : message.getRecipientUserIds()) {
            try {
                // 1. Check preference for IN_APP
                boolean inAppEnabled = template.getSupportsInApp();
                if (inAppEnabled) {
                    inAppEnabled = preferenceRepository.findByUserIdAndTemplateIdAndChannel(userId, template.getId(), Channel.IN_APP)
                            .map(NotificationPreference::getIsEnabled)
                            .orElse(true);
                }

                DeliveryStatus inAppStatus = inAppEnabled ? DeliveryStatus.SENT : DeliveryStatus.SKIPPED;

                // 2. Render templates
                String title = templateRenderer.render(template.getTitleTemplate(), message.getTemplateVariables());
                String body = templateRenderer.render(template.getBodyTemplate(), message.getTemplateVariables());
                String actionUrl = templateRenderer.render(template.getActionUrlTemplate(), message.getTemplateVariables());

                // 3. Save Notification
                Notification notification = Notification.builder()
                        .receiverId(userId)
                        .template(template)
                        .entityId(message.getEntityId())
                        .title(title)
                        .message(body)
                        .actionUrl(actionUrl)
                        .senderId(message.getSenderId())
                        .senderType(message.getSenderType() != null ? SenderType.fromId(message.getSenderType()) : SenderType.SYSTEM)
                        .groupKey(message.getGroupKey())
                        .priority((short) message.getPriority())
                        .status(NotificationStatus.ACTIVE)
                        .expiresAt(message.getExpiresAt())
                        .createdAt(LocalDateTime.now())
                        .build();

                notification = notificationRepository.save(notification);

                // 4. Save In-App delivery status
                NotificationDelivery inAppDelivery = NotificationDelivery.builder()
                        .notification(notification)
                        .channel(Channel.IN_APP)
                        .status(inAppStatus)
                        .sentAt(inAppEnabled ? LocalDateTime.now() : null)
                        .retryCount((short) 5)
                        .build();
                deliveryRepository.save(inAppDelivery);

                // 5. Check preference and save Email delivery if required
                if (template.getSupportsEmail() && message.getPriority() >= 1) {
                    boolean emailEnabled = preferenceRepository.findByUserIdAndTemplateIdAndChannel(userId, template.getId(), Channel.EMAIL)
                            .map(NotificationPreference::getIsEnabled)
                            .orElse(false);

                    DeliveryStatus emailStatus = emailEnabled ? DeliveryStatus.PENDING : DeliveryStatus.SKIPPED;
                    NotificationDelivery emailDelivery = NotificationDelivery.builder()
                            .notification(notification)
                            .channel(Channel.EMAIL)
                            .status(emailStatus)
                            .retryCount((short) 5)
                            .build();
                    deliveryRepository.save(emailDelivery);
                }

                // 6. Push SSE real-time if IN_APP delivery was sent
                if (inAppStatus == DeliveryStatus.SENT) {
                    NotificationSsePayload ssePayload = NotificationSsePayload.builder()
                            .id(notification.getId())
                            .title(notification.getTitle())
                            .message(notification.getMessage())
                            .actionUrl(notification.getActionUrl())
                            .templateCode(template.getCode())
                            .entityType(template.getEntityType() != null ? template.getEntityType().getId() : null)
                            .entityId(notification.getEntityId())
                            .priority(notification.getPriority())
                            .status(notification.getStatus().getId())
                            .createdAt(notification.getCreatedAt())
                            .build();

                    pushSse(userId, template.getCode(), ssePayload);
                }
            } catch (Exception e) {
                log.error("Failed to create notification for user {}: {}", userId, e.getMessage(), e);
            }
        }
    }

    @Override
    @Transactional
    public void withdrawNotifications(RedisNotificationWithdrawMessage message) {
        log.info("Processing notification withdrawal for entity: {} (ID: {})", message.getEntityType(), message.getEntityId());
        EntityType entityType = EntityType.fromId(message.getEntityType());
        
        List<Notification> activeNotifications = notificationRepository.findAllByEntityTypeAndEntityIdAndStatus(
                entityType, message.getEntityId(), NotificationStatus.ACTIVE);

        for (Notification notification : activeNotifications) {
            notification.setStatus(NotificationStatus.WITHDRAWN);
            notificationRepository.save(notification);

            // Push SSE withdrawal payload to receiver to let client hide notification in real-time
            NotificationSsePayload ssePayload = NotificationSsePayload.builder()
                    .id(notification.getId())
                    .title(notification.getTitle())
                    .message(notification.getMessage())
                    .actionUrl(notification.getActionUrl())
                    .templateCode(notification.getTemplate().getCode())
                    .entityType(entityType == null ? null : entityType.getId())
                    .entityId(notification.getEntityId())
                    .priority(notification.getPriority())
                    .status(NotificationStatus.WITHDRAWN.getId())
                    .createdAt(notification.getCreatedAt())
                    .build();

            pushSse(notification.getReceiverId(), notification.getTemplate().getCode(), ssePayload);
        }
    }

    private void pushSse(UUID userId, String templateCode, NotificationSsePayload payload) {
        try {
            List<ReactiveSseEmitter> emitters = sseRegistry.getEmitters(userId.toString()).block();
            if (emitters != null) {
                CustomSseEvent sseEvent = CustomSseEvent.of("NOTIFICATION", templateCode, payload);
                for (var emitter : emitters) {
                    emitter.sendEvent(sseEvent).subscribe(success -> {
                        if (!success) {
                            log.warn("Failed to push event via SSE to user {}, session {}", userId, emitter.getSessionId());
                        }
                    });
                }
            }
        } catch (Exception e) {
            log.error("Failed to send SSE notification to user {}: {}", userId, e.getMessage());
        }
    }

    @Override
    @Transactional
    public void markSeen(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        
        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        if (notification.getSeenAt() == null) {
            notification.setSeenAt(LocalDateTime.now());
            notificationRepository.save(notification);
        }
    }

    @Override
    public long markSeen(List<UUID> notificationIds, UUID userId) {
        List<Notification> notifications = notificationRepository.findAllById(notificationIds);

        for (Notification notification : notifications) {
            if (!notification.getReceiverId().equals(userId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
            }

            if (notification.getSeenAt() == null) {
                notification.setSeenAt(LocalDateTime.now());
            }
        }

        return notificationRepository.saveAll(notifications).size();
    }

    @Override
    @Transactional
    public void markAllSeen(UUID userId) {
        List<Notification> unseen = notificationRepository.findByReceiverIdAndSeenAtIsNull(userId);
        LocalDateTime now = LocalDateTime.now();
        for (Notification n : unseen) {
            n.setSeenAt(now);
        }
        notificationRepository.saveAll(unseen);
    }

    @Override
    @Transactional
    public void markRead(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        
        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        LocalDateTime now = LocalDateTime.now();
        boolean updated = false;
        
        if (notification.getSeenAt() == null) {
            notification.setSeenAt(now);
            updated = true;
        }
        if (notification.getReadAt() == null) {
            notification.setReadAt(now);
            updated = true;
        }
        
        if (updated) {
            notificationRepository.save(notification);
        }
    }

    @Override
    @Transactional
    public void markAllRead(UUID userId) {
        // Query to find all notifications that are unread
        Page<Notification> unreadPage = notificationRepository.findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(userId, Pageable.unpaged());
        LocalDateTime now = LocalDateTime.now();
        List<Notification> unreadList = unreadPage.getContent();
        for (Notification n : unreadList) {
            if (n.getSeenAt() == null) {
                n.setSeenAt(now);
            }
            n.setReadAt(now);
        }
        notificationRepository.saveAll(unreadList);
    }

    @Override
    @Transactional
    public void deleteNotification(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        
        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        notification.setStatus(NotificationStatus.WITHDRAWN);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, Pageable pageable) {
        Page<Notification> page;
        if (unreadOnly) {
            page = notificationRepository.findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(userId, pageable);
        } else {
            page = notificationRepository.findByReceiverIdOrderByCreatedAtDesc(userId, pageable);
        }

        return page.map(n -> {
            NotificationResponse response = NotificationResponse.builder()
                    .id(n.getId())
                    .receiverId(n.getReceiverId())
                    .title(n.getTitle())
                    .message(n.getMessage())
                    .actionUrl(n.getActionUrl())
                    .entityType(n.getTemplate().getEntityType() != null ? n.getTemplate().getEntityType().getId() : null)
                    .entityId(n.getEntityId())
                    .senderType(n.getSenderType() != null ? n.getSenderType().getId() : null)
                    .senderId(n.getSenderId())
                    .groupKey(n.getGroupKey())
                    .priority(n.getPriority())
                    .status(n.getStatus().getId())
                    .seenAt(n.getSeenAt())
                    .readAt(n.getReadAt())
                    .createdAt(n.getCreatedAt())
                    .build();

            // Resolve sender details from userGrpcService
            if (n.getSenderId() != null) {
                try {
                    userGrpcService.getUserById(n.getSenderId()).ifPresent(user -> {
                        if (user.hasFullName()) {
                            response.setSenderName(user.getFullName().getValue());
                        }
                        if (user.hasAvatarUrl()) {
                            response.setSenderAvatarUrl(user.getAvatarUrl().getValue());
                        }
                    });
                } catch (Exception e) {
                    log.error("Failed to resolve sender metadata from User Service for sender: {}", n.getSenderId(), e);
                }
            }
            return response;
        });
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnseenCount(UUID userId) {
        return notificationRepository.countByReceiverIdAndSeenAtIsNull(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByReceiverIdAndReadAtIsNull(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationPreferenceResponse> getPreferences(UUID userId) {
        List<NotificationTemplate> templates = templateRepository.findAll();
        List<NotificationPreference> userPrefs = preferenceRepository.findByUserId(userId);

        Map<UUID, Map<Channel, Boolean>> prefMap = userPrefs.stream()
                .collect(Collectors.groupingBy(
                        pref -> pref.getId().getTemplateId(),
                        Collectors.toMap(
                                pref -> pref.getId().getChannel(),
                                NotificationPreference::getIsEnabled
                        )
                ));

        List<NotificationPreferenceResponse> responses = new ArrayList<>();
        for (NotificationTemplate t : templates) {
            Map<Channel, Boolean> tPrefs = prefMap.getOrDefault(t.getId(), Collections.emptyMap());
            
            boolean inAppEnabled = t.getSupportsInApp() && tPrefs.getOrDefault(Channel.IN_APP, true);
            boolean emailEnabled = t.getSupportsEmail() && tPrefs.getOrDefault(Channel.EMAIL, false);

            responses.add(NotificationPreferenceResponse.builder()
                    .templateId(t.getId())
                    .templateCode(t.getCode())
                    .templateName(t.getName())
                    .supportsInApp(t.getSupportsInApp())
                    .supportsEmail(t.getSupportsEmail())
                    .inAppEnabled(inAppEnabled)
                    .emailEnabled(emailEnabled)
                    .build());
        }

        return responses;
    }

    @Override
    @Transactional
    public void updatePreferences(UUID userId, List<UpdatePreferenceRequest> requests) {
        for (UpdatePreferenceRequest req : requests) {
            UUID templateId = req.getTemplateId();
            Channel channel = Channel.fromId(req.getChannel());
            
            NotificationTemplate template = templateRepository.findById(templateId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification template not found"));

            NotificationPreference.NotificationPreferenceId id = NotificationPreference.NotificationPreferenceId.builder()
                    .userId(userId)
                    .templateId(templateId)
                    .channel(channel)
                    .build();

            NotificationPreference preference = preferenceRepository.findById(id)
                    .orElseGet(() -> NotificationPreference.builder()
                            .id(id)
                            .template(template)
                            .build());

            preference.setIsEnabled(req.isEnabled());
            preference.setUpdatedAt(LocalDateTime.now());
            preferenceRepository.save(preference);
        }
    }
}
