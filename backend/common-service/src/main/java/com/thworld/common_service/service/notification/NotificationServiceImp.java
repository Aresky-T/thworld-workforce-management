package com.thworld.common_service.service.notification;

import com.thworld.common_service.dto.SseEvent;
import com.thworld.common_service.dto.notification.*;
import com.thworld.common_service.entity.*;
import com.thworld.common_service.enumerate.*;
import com.thworld.common_service.event.publisher.RedisEventPublisher;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.notification.NotificationScopeContext;
import com.thworld.common_service.notification.NotificationScopeResolver;
import com.thworld.common_service.notification.renderer.NotificationTemplateRenderer;
import com.thworld.common_service.repository.*;
import com.thworld.common_service.service.user.UserGrpcService;
import com.thworld.common_service.sse.event.CustomSseEvent;
import com.thworld.common_service.sse.registry.ReactiveSseEmitterRegistry;
import com.thworld.common_service.utils.GeneralResources;
import com.thworld.common_service.utils.JpaSpecUtils;
import com.thworld.common_service.utils.Messages;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
public class NotificationServiceImp implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationTemplateRepository templateRepository;
    private final GroupNotificationPermissionRepository notificationPermissionRepository;
    private final NotificationDeliveryRepository deliveryRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final StaffRepository staffRepository;
    private final ReactiveSseEmitterRegistry sseRegistry;
    private final UserGrpcService userGrpcService;
    private final NotificationTemplateRenderer templateRenderer;
    private final Messages messages;
    private final TransactionTemplate transactionTemplate;
    private final RedisEventPublisher redisEventPublisher;
    private final Map<NotificationScope, NotificationScopeResolver> scopeResolverMap;

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    public NotificationServiceImp(
            NotificationRepository notificationRepository,
            NotificationTemplateRepository templateRepository,
            GroupNotificationPermissionRepository notificationPermissionRepository,
            NotificationDeliveryRepository deliveryRepository,
            NotificationPreferenceRepository preferenceRepository,
            StaffRepository staffRepository,
            ReactiveSseEmitterRegistry sseRegistry,
            UserGrpcService userGrpcService,
            List<NotificationScopeResolver> scopeResolvers,
            NotificationTemplateRenderer templateRenderer,
            Messages messages,
            TransactionTemplate transactionTemplate,
            RedisEventPublisher redisEventPublisher
    ) {
        this.notificationRepository = notificationRepository;
        this.templateRepository = templateRepository;
        this.notificationPermissionRepository = notificationPermissionRepository;
        this.deliveryRepository = deliveryRepository;
        this.preferenceRepository = preferenceRepository;
        this.staffRepository = staffRepository;
        this.templateRenderer = templateRenderer;
        this.sseRegistry = sseRegistry;
        this.userGrpcService = userGrpcService;
        this.messages = messages;
        this.transactionTemplate = transactionTemplate;
        this.redisEventPublisher = redisEventPublisher;
        this.scopeResolverMap = scopeResolvers.stream()
                .collect(Collectors.toMap(NotificationScopeResolver::getScopeType, Function.identity()));
    }

    @Override
    @Transactional
    public void createNotifications(RedisNotificationMessage message) {
        log.info("Processing notification creation for template: {}", message.getTemplateCode());
        NotificationTemplate template = templateRepository.findByCode(message.getTemplateCode())
                .orElseThrow(() -> new CommonException(
                        messages.get("com.thworld.common_service/error.notification_template_not_found_by_code",
                                message.getTemplateCode())));
        // Render template to notification info
        String title = templateRenderer.render(template.getTitleTemplate(), message.getTemplateVariables());
        String body = templateRenderer.render(template.getBodyTemplate(), message.getTemplateVariables());
        String actionUrl = templateRenderer.render(template.getActionUrlTemplate(), message.getTemplateVariables());

        // Get template permissions
        List<GroupNotificationPermission> templatePermissions = notificationPermissionRepository.findByTemplate(template);
        List<String> templatePermittedRoles = templatePermissions.stream()
                .map(GroupNotificationPermission::getGroupCode).distinct().toList();

        if (templatePermittedRoles.isEmpty()) {
            log.warn("No permitted group code not found for template {}", template.getCode());
            return; // Skip tạo notification
        }

        // Get users from auth-service by group codes
        Map<String, List<UUID>> groupUserIdsMap = userGrpcService.getUserIdsGroupedByGroupCodes(templatePermittedRoles);
        Map<NotificationPermissionType, Map<String, List<UUID>>> groupUserIdsByPermissionTypeMap = templatePermissions
                .stream().collect(Collectors.groupingBy(
                        GroupNotificationPermission::getPermissionType,
                        Collectors.groupingBy(
                                GroupNotificationPermission::getGroupCode,
                                Collectors.flatMapping(
                                        p -> groupUserIdsMap.getOrDefault(p.getGroupCode(), Collections.emptyList()).stream(),
                                        Collectors.toList()
                                )
                        )
                ));

        // Validate message sender
        UUID senderAccountId = message.getSender() == null ? null : message.getSender().getAccountId();
        Map<String, List<UUID>> senderGroupUserIdsMap = groupUserIdsByPermissionTypeMap.get(NotificationPermissionType.SENDER);
        boolean hasSendNotificationPermission = senderAccountId != null
                && senderGroupUserIdsMap.values().stream().flatMap(Collection::stream).anyMatch(senderAccountId::equals);
        if (!hasSendNotificationPermission) {
            log.warn("User {} does not have permission to send notifications", senderAccountId);
            return;
        }

        // Resolve target users
        Map<String, List<UUID>> targetGroupUserIdsMap = groupUserIdsByPermissionTypeMap.get(NotificationPermissionType.RECEIVER);
        if (GeneralResources.isNullOrEmpty(targetGroupUserIdsMap)) {
            log.warn("No RECEIVER groups configured for template {}", template.getCode());
            return;
        }

        NotificationScope scopeType = template.getScope();
        NotificationScopeContext scopeContext = NotificationScopeContext.from(message, template);
        NotificationScopeResolver resolver = scopeResolverMap.get(scopeType);
        if (resolver == null) {
            log.warn("No ScopeResolver registered for scope type: {}", scopeType);
            return;
        }

        Set<UUID> targetUserIds = resolver.getTargetUserIds(scopeContext, targetGroupUserIdsMap);
        if (GeneralResources.isNullOrEmpty(targetUserIds)) {
            log.warn("ScopeResolver [{}] returned empty targets for template {}", scopeType, template.getCode());
            return;
        }

        // Track (userId + groupCode) đã xử lý để deduplicate
        Set<String> processedKeys = new HashSet<>();

        for (Map.Entry<String, List<UUID>> entry : targetGroupUserIdsMap.entrySet()) {
            String groupCode = entry.getKey();
            List<UUID> usersInGroup = entry.getValue().stream()
                    .filter(targetUserIds::contains).toList();

            for (UUID userId : usersInGroup) {
                if (!targetUserIds.contains(userId)) {
                    log.warn("List targetUserIds of group [{}] is null or empty!", groupCode);
                    continue;
                }

                String duplicateKey = userId + ":" + groupCode;
                if (!processedKeys.add(duplicateKey)) {
                    continue;
                }

                try {
                    createNotificationForUser(userId, groupCode, template, message, title, body, actionUrl);
                } catch (Exception e) {
                    log.error("Failed to create notification for user {} group {}: {}",
                            userId, groupCode, e.getMessage(), e);
                }
            }
        }
    }

    @Override
    public void createNotificationsVer2(RedisNotificationMessage message) {
        log.info("Processing notifications for ver2 template {}", message.getTemplateCode());
        NotificationTemplate template = templateRepository.findByCode(message.getTemplateCode())
                .orElseThrow(() -> new CommonException(
                        messages.get("com.thworld.common_service/error.notification_template_not_found_by_code",
                                message.getTemplateCode())));

        // 1. Render template info
        String title = templateRenderer.render(template.getTitleTemplate(), message.getTemplateVariables());
        String body = templateRenderer.render(template.getBodyTemplate(), message.getTemplateVariables());
        String actionUrl = templateRenderer.render(template.getActionUrlTemplate(), message.getTemplateVariables());

        // Get template permissions
        List<GroupNotificationPermission> templatePermissions = notificationPermissionRepository.findByTemplate(template);
        List<String> templatePermittedRoles = templatePermissions.stream()
                .map(GroupNotificationPermission::getGroupCode).distinct().toList();

        if (templatePermittedRoles.isEmpty()) {
            log.warn("No permitted group code not found for template {}", template.getCode());
            return; // Skip tạo notification
        }

        // Get users from auth-service by group codes
        Map<String, List<UUID>> groupUserIdsMap = userGrpcService.getUserIdsGroupedByGroupCodes(templatePermittedRoles);

        // Gom nhóm theo SENDER và RECEIVER (Hỗ trợ cả quyền ALL)
        Map<String, List<UUID>> senderGroupUserIdsMap = new LinkedHashMap<>();
        Map<String, List<UUID>> targetGroupUserIdsMap = new LinkedHashMap<>();

        for (GroupNotificationPermission perm : templatePermissions) {
            String groupCode = perm.getGroupCode();
            List<UUID> users = groupUserIdsMap.getOrDefault(groupCode, Collections.emptyList());
            NotificationPermissionType type = perm.getPermissionType();

            if (NotificationPermissionType.SENDER.equals(type) || NotificationPermissionType.ALL.equals(type)) {
                senderGroupUserIdsMap.put(groupCode, users);
            }
            if (NotificationPermissionType.RECEIVER.equals(type) || NotificationPermissionType.ALL.equals(type)) {
                targetGroupUserIdsMap.put(groupCode, users);
            }
        }

        // 4. Kiểm tra quyền người gửi (Hỗ trợ SYSTEM/SERVICE và chống NullPointerException)
        SenderType senderType = message.getSenderType() != null
                ? SenderType.fromId(message.getSenderType())
                : SenderType.SYSTEM;
        UUID senderAccountId = message.getSender() != null ? message.getSender().getAccountId() : null;

        if (!SenderType.SYSTEM.equals(senderType) && !SenderType.SERVICE.equals(senderType)) {
            boolean hasSendPermission = senderAccountId != null
                    && senderGroupUserIdsMap.values().stream()
                    .flatMap(Collection::stream)
                    .anyMatch(senderAccountId::equals);
            if (!hasSendPermission) {
                log.warn("User {} does not have permission to send notifications for template {}", senderAccountId, template.getCode());
                return;
            }
        }

        // 5. Phân giải danh sách người nhận theo Scope
        if (GeneralResources.isNullOrEmpty(targetGroupUserIdsMap)) {
            log.warn("No RECEIVER groups configured for template {}", template.getCode());
            return;
        }

        NotificationScope scopeType = template.getScope();
        NotificationScopeResolver resolver = scopeResolverMap.get(scopeType);
        if (resolver == null) {
            log.warn("No ScopeResolver registered for scope type: {}", scopeType);
            return;
        }

        NotificationScopeContext scopeContext = NotificationScopeContext.from(message, template);
        Set<UUID> targetUserIds = resolver.getTargetUserIds(scopeContext, targetGroupUserIdsMap);
        if (GeneralResources.isNullOrEmpty(targetUserIds)) {
            log.warn("ScopeResolver [{}] returned empty targets for template {}", scopeType, template.getCode());
            return;
        }

        // 6. Thực thi Batch DB Insert trong Transaction & chuẩn bị danh sách đẩy SSE
        List<Notification> savedNotifications = transactionTemplate.execute(status ->
                saveNotificationsBatch(
                        targetGroupUserIdsMap, targetUserIds, template, message,
                        senderAccountId, senderType, title, body, actionUrl
                ));

        // 7. Đẩy SSE SAU KHI Transaction đã commit thành công
        if (!GeneralResources.isNullOrEmpty(savedNotifications)) {
            for (Notification notification : savedNotifications) {
                NotificationSsePayload ssePayload = buildSsePayload(notification, template);
                pushSse(notification.getReceiverId(), template.getCode(), notification.getReceiverGroupCode(), ssePayload);
            }
        }
    }

    @Override
    @Transactional
    public void withdrawNotifications(RedisNotificationWithdrawMessage message) {
        log.info("Processing notification withdrawal for entity: {} (ID: {})", message.getEntityType(),
                message.getEntityId());
        EntityType entityType = EntityType.fromId(message.getEntityType());

        List<Notification> activeNotifications = notificationRepository.findAllByEntityTypeAndEntityIdAndStatus(
                entityType, message.getEntityId(), NotificationStatus.ACTIVE);

        for (Notification notification : activeNotifications) {
            notification.setStatus(NotificationStatus.WITHDRAWN);
        }
        notificationRepository.saveAll(activeNotifications);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (Notification notification : activeNotifications) {
                    NotificationTemplate template = notification.getTemplate();
                    NotificationSsePayload ssePayload = buildSsePayload(notification, template);
                    pushSse(notification.getReceiverId(), notification.getTemplate().getCode(),
                            notification.getReceiverGroupCode(), ssePayload);
                }
            }
        });
    }

    @Override
    @Transactional
    public void markSeen(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        messages.get("com.thworld.common_service/error.notification_not_found")));

        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    messages.get("com.thworld.common_service/error.access_denied"));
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
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        messages.get("com.thworld.common_service/error.access_denied"));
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
        notificationRepository.bulkMarkAllSeenByUser(userId, LocalDateTime.now());
        /*List<Notification> unseen = notificationRepository.findByReceiverIdAndSeenAtIsNull(userId);
        seenNotifications(unseen);*/
    }

    @Override
    @Transactional
    public void markAllSeen(UUID userId, String groupCode) {
        notificationRepository.bulkMarkAllSeenByUserAndGroup(userId, groupCode, LocalDateTime.now());
        /*List<Notification> unseen = notificationRepository
                .findUnseenByUserAndGroup(userId, groupCode);
        seenNotifications(unseen);*/
    }

    @SuppressWarnings("unused")
    private void seenNotifications(List<Notification> unseenList) {
        LocalDateTime now = LocalDateTime.now();
        for (Notification n : unseenList) {
            n.setSeenAt(now);
        }
        notificationRepository.saveAll(unseenList);
    }

    @Override
    @Transactional
    public void markRead(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        messages.get("com.thworld.common_service/error.notification_not_found")));

        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    messages.get("com.thworld.common_service/error.access_denied"));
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
        notificationRepository.bulkMarkAllReadByUser(userId, LocalDateTime.now());
        /*Page<Notification> unreadPage = notificationRepository
                .findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(userId, Pageable.unpaged());
        readNotifications(unreadPage.getContent());*/
    }

    @Override
    @Transactional
    public void markAllRead(UUID userId, String groupCode) {
        notificationRepository.bulkMarkAllReadByUserAndGroup(userId, groupCode, LocalDateTime.now());
        /*List<Notification> unreadList = notificationRepository.findUnreadByUserAndGroup(userId, groupCode);
        readNotifications(unreadList);*/
    }

    @SuppressWarnings("unused")
    private void readNotifications(List<Notification> unreadList) {
        LocalDateTime now = LocalDateTime.now();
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        messages.get("com.thworld.common_service/error.notification_not_found")));

        if (!notification.getReceiverId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    messages.get("com.thworld.common_service/error.access_denied"));
        }

        notification.setStatus(NotificationStatus.WITHDRAWN);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(pageable, Set.of(), Sort.unsorted(), MAX_PAGE_SIZE);
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByReceiverIdAndReadAtIsNullOrderByCreatedAtDesc(userId, safePageable)
                : notificationRepository.findByReceiverIdOrderByCreatedAtDesc(userId, safePageable);
        return mapPageToResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getNotifications(UUID userId, boolean unreadOnly, List<SenderType> senderTypes, Pageable pageable) {
        if (senderTypes == null || senderTypes.isEmpty()) {
            return getNotifications(userId, unreadOnly, pageable);
        }
        Pageable safePageable = JpaSpecUtils.sanitizePageable(pageable, Set.of(), Sort.unsorted(), MAX_PAGE_SIZE);
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByReceiverIdAndReadAtIsNullAndSenderTypeInOrderByCreatedAtDesc(userId, senderTypes, safePageable)
                : notificationRepository.findByReceiverIdAndSenderTypeInOrderByCreatedAtDesc(userId, senderTypes, safePageable);
        return mapPageToResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationResponse> getNotifications(UUID userId, String groupCode, boolean unreadOnly, Pageable pageable) {
        Pageable safePageable = JpaSpecUtils.sanitizePageable(pageable, Set.of(), Sort.unsorted(), MAX_PAGE_SIZE);
        Page<Notification> page = unreadOnly
                ? notificationRepository.findByReceiverIdAndGroupCodeOrNullAndStatusAndReadAtIsNull(userId, groupCode,
                NotificationStatus.ACTIVE, safePageable)
                : notificationRepository.findByReceiverIdAndGroupCodeOrNullAndStatus(userId, groupCode,
                NotificationStatus.ACTIVE, safePageable);
        return mapPageToResponse(page);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnseenCount(UUID userId) {
        return notificationRepository.countByReceiverIdAndSeenAtIsNull(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId, String groupCode) {
        return notificationRepository.countUnreadByUserAndGroup(userId, groupCode);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByReceiverIdAndReadAtIsNull(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnseenCount(UUID userId, String groupCode) {
        return notificationRepository.countUnseenByUserAndGroup(userId, groupCode);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationPreferenceResponse> getPreferences(UUID userId, String groupCode) {
        List<NotificationTemplate> templates = notificationPermissionRepository
                .findByGroupCodeAndPermissionType(groupCode, NotificationPermissionType.RECEIVER)
                .stream().map(GroupNotificationPermission::getTemplate)
                .distinct().toList();

        List<NotificationPreference> userPrefs = preferenceRepository.findByUserId(userId);

        Map<UUID, Boolean> prefMap = userPrefs.stream()
                .collect(Collectors.toMap(p -> p.getId().getTemplateId(), NotificationPreference::getIsEnabled));

        List<NotificationPreferenceResponse> responses = new ArrayList<>();
        for (NotificationTemplate templ : templates) {
            boolean isEnabled = prefMap.getOrDefault(templ.getId(), Boolean.TRUE);
            responses.add(NotificationPreferenceResponse.builder()
                    .templateId(templ.getId())
                    .templateCode(templ.getCode())
                    .templateName(templ.getName())
                    .templateDescription(templ.getDescription())
                    .enabled(isEnabled)
                    .build());
        }

        return responses;
    }

    @Override
    @Transactional
    public void updatePreferences(UUID userId, List<UpdatePreferenceRequest> requests) {
        for (UpdatePreferenceRequest req : requests) {
            UUID templateId = req.getTemplateId();
            // Channel channel = Channel.fromId(req.getChannel());

            NotificationTemplate template = templateRepository.findById(templateId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            messages.get("com.thworld.common_service/error.notification_template_not_found")));

            NotificationPreference.NotificationPreferenceId id = NotificationPreference.NotificationPreferenceId
                    .builder()
                    .userId(userId)
                    .templateId(templateId)
                    .groupCode("unallowed")
                    //.channel(channel)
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

    @Override
    @Transactional
    public void updatePreferences(UUID userId, String groupCode, List<UpdatePreferenceRequest> requests) {
        Set<UUID> allowedTemplateIds = notificationPermissionRepository
                .findByGroupCodeAndPermissionType(groupCode, NotificationPermissionType.RECEIVER)
                .stream().map(p -> p.getTemplate().getId()).collect(Collectors.toSet());
        if (allowedTemplateIds.isEmpty()) return;

        List<NotificationPreference> toSavePreferences = new ArrayList<>();

        for (UpdatePreferenceRequest req : requests) {
            UUID templateId = req.getTemplateId();
            // Get template and verify
            NotificationTemplate template = templateRepository.findById(templateId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            messages.get("com.thworld.common_service/error.notification_template_not_found")));

            if (!allowedTemplateIds.contains(templateId)) {
                throw new CommonException(messages.get("com.thworld.common_service/error.notification_template_not_found", template.getName()));
            }
            // Get preference and update
            NotificationPreference.NotificationPreferenceId preferenceId = NotificationPreference.NotificationPreferenceId
                    .builder().userId(userId).templateId(templateId).groupCode(groupCode).build();
            NotificationPreference preference = preferenceRepository.findById(preferenceId)
                    .orElseGet(() -> NotificationPreference.builder().id(preferenceId).template(template).build());
            preference.setIsEnabled(req.isEnabled());
            preference.setUpdatedAt(LocalDateTime.now());
            toSavePreferences.add(preference);
        }
        if (!toSavePreferences.isEmpty()) {
            preferenceRepository.saveAll(toSavePreferences);
        }
    }

    private List<Notification> saveNotificationsBatch(
            Map<String, List<UUID>> targetGroupUserIdsMap,
            Set<UUID> targetUserIds,
            NotificationTemplate template,
            RedisNotificationMessage message,
            UUID senderAccountId,
            SenderType senderType,
            String title, String body, String actionUrl
    ) {
        // Batch query 1 lần lấy toàn bộ preferences của targetUserIds
        Map<String, Boolean> userPreferenceMap = preferenceRepository
                .findByUserIdsAndTemplateId(targetUserIds, template.getId())
                .stream()
                .collect(Collectors.toMap(
                        p -> p.getId().getUserId() + ":" + p.getId().getGroupCode(),
                        NotificationPreference::getIsEnabled,
                        (existing, replacement) -> existing
                ));

        Set<String> processedKeys = new HashSet<>();
        List<Notification> notificationsToSave = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (Map.Entry<String, List<UUID>> entry : targetGroupUserIdsMap.entrySet()) {
            String groupCode = entry.getKey();
            List<UUID> groupUsers = entry.getValue();
            for (UUID userId : groupUsers) {
                if (!targetUserIds.contains(userId)) {
                    continue;
                }

                String key = userId + ":" + groupCode;
                if (!processedKeys.add(key)) {
                    continue;
                }

                // Kiểm tra preference từ Map trong bộ nhớ (mặc định là true)
                boolean isEnabled = userPreferenceMap.getOrDefault(key, true);
                if (!isEnabled) {
                    log.debug("Skipped notification for user={}, template={}, groupCode={}", userId, template.getCode(), groupCode);
                    continue;
                }

                Notification notification = Notification.builder()
                        .receiverId(userId)
                        .receiverGroupCode(groupCode)
                        .template(template)
                        .entityId(message.getEntityId())
                        .title(title)
                        .message(body)
                        .actionUrl(actionUrl)
                        .senderId(senderAccountId)
                        .senderType(senderType)
                        .groupKey(message.getGroupKey())
                        .priority((short) message.getPriority())
                        .status(NotificationStatus.ACTIVE)
                        .expiresAt(message.getExpiresAt())
                        .createdAt(now)
                        .build();

                notificationsToSave.add(notification);
            }
        }

        if (notificationsToSave.isEmpty()) {
            return Collections.emptyList();
        }

        // Batch Insert Notifications
        List<Notification> savedNotifications = notificationRepository.saveAll(notificationsToSave);

        // Batch Insert NotificationDeliveries (retryCount 0)
        List<NotificationDelivery> deliveriesToSave = savedNotifications.stream()
                .map(n -> buildNotificationDelivery(n, now))
                .toList();
        deliveryRepository.saveAll(deliveriesToSave);
        return savedNotifications;
    }

    private void createNotificationForUser(
            UUID userId, String groupCode,
            NotificationTemplate template,
            RedisNotificationMessage message,
            String title, String body, String actionUrl
    ) {
        try {
            // 1. Check preference for IN_APP
            NotificationPreference.NotificationPreferenceId preferenceId =
                    NotificationPreference.NotificationPreferenceId.builder()
                            .userId(userId).templateId(template.getId()).groupCode(groupCode)
                            .build();

            boolean isNotificationEnabled = preferenceRepository
                    .findById(preferenceId)
                    .map(NotificationPreference::getIsEnabled)
                    .orElse(true);

            if (!isNotificationEnabled) {
                log.debug("Skipped create notification for user={}, template={}, groupCode={}",
                        userId, template.getCode(), groupCode);
                return;
            }

            // 2. Save Notification
            Notification notification = Notification.builder()
                    .receiverId(userId)
                    .receiverGroupCode(groupCode)
                    .template(template)
                    .entityId(message.getEntityId())
                    .title(title)
                    .message(body)
                    .actionUrl(actionUrl)
                    .senderId(message.getSender() != null ? message.getSender().getAccountId() : null)
                    .senderType(message.getSenderType() != null ? SenderType.fromId(message.getSenderType())
                            : SenderType.SYSTEM)
                    .groupKey(message.getGroupKey())
                    .priority((short) message.getPriority())
                    .status(NotificationStatus.ACTIVE)
                    .expiresAt(message.getExpiresAt())
                    .createdAt(LocalDateTime.now())
                    .build();

            notification = notificationRepository.save(notification);

            // 3. Save In-App delivery status
            NotificationDelivery notificationDelivery = buildNotificationDelivery(notification, LocalDateTime.now());
            deliveryRepository.save(notificationDelivery);

            // 4. Push SSE real-time if IN_APP delivery was sent
            NotificationSsePayload ssePayload = buildSsePayload(notification, template);
            pushSse(userId, template.getCode(), groupCode, ssePayload);
        } catch (Exception e) {
            log.error("Failed to create notification for user {}: {}", userId, e.getMessage(), e);
        }
    }

    private void pushSse(UUID userId, String templateCode, String receiverGroupCode, NotificationSsePayload payload) {
        SseEvent sseEvent = new SseEvent(
                userId.toString(),
                receiverGroupCode,
                "NOTIFICATION",
                templateCode,
                payload
        );
        redisEventPublisher.publish(sseEvent);
    }

    /**
     * Dùng khi ứng dụng chỉ chạy duy nhất 1 instance (monolith nhỏ, môi trường dev/internal) và muốn tối ưu hiệu năng, giảm tải hạ tầng.
     * */
    private void pushSseOld(UUID userId, String templateCode, String receiverGroupCode, NotificationSsePayload payload) {
        CustomSseEvent sseEvent = CustomSseEvent.of("NOTIFICATION", templateCode, payload);
        sseRegistry.getEmitters(userId.toString())
                .subscribe(
                        emitters -> {
                            for (var emitter : emitters) {
                                if (receiverGroupCode != null && !Objects.equals(receiverGroupCode, emitter.getGroupCode())) {
                                    log.debug("Skipping SSE push: emitter group code [{}] does not match target [{}]",
                                            emitter.getGroupCode(), receiverGroupCode);
                                    continue;
                                }
                                emitter.sendEvent(sseEvent).subscribe(success -> {
                                    if (!success) {
                                        log.warn("Failed to push event via SSE to user {}, session {}",
                                                userId, emitter.getSessionId());
                                    }
                                });
                            }
                        },
                        error -> log.error("Failed to retrieve SSE emitters for user {}: {}", userId, error.getMessage())
                );
    }

    private NotificationSsePayload buildSsePayload(Notification notification, NotificationTemplate template) {
        return NotificationSsePayload.builder()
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
    }

    private NotificationDelivery buildNotificationDelivery(Notification notification, LocalDateTime sentAt) {
        return NotificationDelivery.builder()
                .notification(notification)
                .channel(Channel.IN_APP)
                .status(DeliveryStatus.SENT)
                .sentAt(sentAt)
                .retryCount((short) 0)
                .build();
    }

    private Page<NotificationResponse> mapPageToResponse(Page<Notification> page) {
        Set<UUID> senderAccountIds = page.getContent().stream()
                .map(Notification::getSenderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        // 1. Lấy thông tin người gửi bằng 1 câu Batch Query từ bảng Staff local
        Map<UUID, Staff> staffByAccountId = senderAccountIds.isEmpty()
                ? Collections.emptyMap()
                : staffRepository.findAllByAccountIdIn(senderAccountIds).stream()
                .filter(s -> s.getAccountId() != null)
                .collect(Collectors.toMap(Staff::getAccountId, Function.identity(), (a, b) -> a));

        return page.map(n -> mapToResponse(n, staffByAccountId));
    }

    private NotificationResponse mapToResponse(Notification n, Map<UUID, Staff> staffByAccountId) {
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
            Staff senderStaff = staffByAccountId.get(n.getSenderId());
            if (senderStaff != null) {
                response.setSenderName(senderStaff.getFullName());
                response.setSenderAvatarUrl(senderStaff.getAvatarUrl());
            } else {
                // Fallback sang gRPC nếu tài khoản người gửi không nằm trong bảng staffs (VD: SuperAdmin)
                try {
                    userGrpcService.getUserById(n.getSenderId(), false).ifPresent(user -> {
                        if (user.hasFullName()) response.setSenderName(user.getFullName().getValue());
                        if (user.hasAvatarUrl()) response.setSenderAvatarUrl(user.getAvatarUrl().getValue());
                    });
                } catch (Exception e) {
                    log.error("Failed to resolve sender metadata from User Service for sender: {}", n.getSenderId(), e);
                }
            }
        }
        return response;
    }
}
