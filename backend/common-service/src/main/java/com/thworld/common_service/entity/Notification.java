package com.thworld.common_service.entity;

import com.thworld.common_service.enumerate.NotificationStatus;
import com.thworld.common_service.enumerate.SenderType;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "notifications")
public class Notification implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @Column(name = "receiver_id", nullable = false)
    private UUID receiverId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "template_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_notifications_template")
    )
    private NotificationTemplate template;

    @Column(name = "entity_id")
    private UUID entityId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "action_url", columnDefinition = "TEXT")
    private String actionUrl;

    @Column(name = "sender_id")
    private UUID senderId;

    @Column(name = "sender_type", length = 50)
    @Enumerated(EnumType.STRING)
    private SenderType senderType;

    @Column(name = "group_key", length = 50)
    private String groupKey;

    @Column(name = "seen_at")
    private LocalDateTime seenAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Builder.Default
    @Column(name = "priority", nullable = false)
    private Short priority = 0;

    @Column(name = "status", nullable = false, length = 20)
    private NotificationStatus status;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "notification", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<NotificationDelivery> notificationDeliveries;

    @Column(name = "receiver_group_code", length = 100)
    private String receiverGroupCode;
}
