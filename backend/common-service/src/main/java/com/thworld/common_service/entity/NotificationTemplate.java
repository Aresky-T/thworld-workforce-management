package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.EntityType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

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

    @Column(name = "entity_type", nullable = false, length = 20)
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
}
