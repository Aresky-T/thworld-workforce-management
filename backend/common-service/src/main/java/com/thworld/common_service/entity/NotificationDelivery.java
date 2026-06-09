package com.thworld.common_service.entity;

import com.thworld.common_service.enumerate.Channel;
import com.thworld.common_service.enumerate.DeliveryStatus;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Ghi lại trạng thái gửi thực tế của một thông báo qua một kênh cụ thể
 * */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "notification_deliveries")
public class NotificationDelivery implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "notification_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_deliveries_notification")
    )
    private Notification notification;

    @Column(name = "channel", nullable = false, length = 20)
    private Channel channel;

    @Builder.Default
    @Column(name = "status", nullable = false, length = 20)
    private DeliveryStatus status = DeliveryStatus.PENDING;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Column(name = "failed_at")
    private LocalDateTime failedAt;

    @Builder.Default
    @Column(name = "retry_count", nullable = false)
    private Short retryCount = 0;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;
}
