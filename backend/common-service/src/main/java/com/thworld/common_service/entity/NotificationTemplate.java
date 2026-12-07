package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.EntityType;
import com.thworld.common_service.enumerate.NotificationPermissionType;
import com.thworld.common_service.enumerate.NotificationScope;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Quản lý mẫu thông báo
 * */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(
        name = "notification_templates",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_notification_templates_code",
                columnNames = "code"
        )
)
public class NotificationTemplate extends AuditableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @Column(name = "code", nullable = false, length = 100)
    private String code;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "title_template", nullable = false)
    private String titleTemplate;

    @Column(name = "body_template", nullable = false, columnDefinition = "TEXT")
    private String bodyTemplate;

    @Column(name = "entity_type", nullable = false, length = 100)
    @Enumerated(EnumType.STRING)
    private EntityType entityType;

    @Column(name = "action_url_template", length = 500)
    private String actionUrlTemplate;

    @Builder.Default
    @Column(name = "supports_in_app", nullable = false)
    private Boolean supportsInApp = true;

    @Builder.Default
    @Column(name = "supports_email", nullable = false)
    private Boolean supportsEmail = false;

    @Column(name = "scope", nullable = false, length = 50)
    private NotificationScope scope;

    @OneToMany(mappedBy = "template")
    private List<GroupNotificationPermission> groupNotificationPermissions;

    public List<String> getSenderGroupCodes () {
        if (groupNotificationPermissions == null) {
            return Collections.emptyList();
        }

        return groupNotificationPermissions.stream()
                .filter(gnp -> NotificationPermissionType.SENDER.equals(gnp.getPermissionType()))
                .map(GroupNotificationPermission::getGroupCode)
                .toList();
    }

    public List<String> getReceiverGroupCodes () {
        if (groupNotificationPermissions == null) {
            return Collections.emptyList();
        }

        return groupNotificationPermissions.stream()
                .filter(gnp -> NotificationPermissionType.RECEIVER.equals(gnp.getPermissionType()))
                .map(GroupNotificationPermission::getGroupCode)
                .toList();
    }
}
