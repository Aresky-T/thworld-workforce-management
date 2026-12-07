package com.thworld.common_service.entity;

import com.thworld.common_service.enumerate.Channel;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Cấu hình tùy chọn thông báo của từng user.
 * Cho phép user tự quyết định nhận loại thông báo nào, qua kênh nào hay không.
 * */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "notification_preferences")
public class NotificationPreference implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @EmbeddedId
    private NotificationPreferenceId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "template_id",
            insertable = false, updatable = false,
            foreignKey = @ForeignKey(name = "fk_preferences_template")
    )
    private NotificationTemplate template;

    @Builder.Default
    @Column(name = "is_enabled", nullable = false)
    private Boolean isEnabled = true;

    @Builder.Default
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Embeddable
    public static class NotificationPreferenceId implements Serializable {

        @Column(name = "user_id", nullable = false)
        private UUID userId;

        @Column(name = "template_id", nullable = false)
        private UUID templateId;

        @Column(name = "group_code", nullable = false)
        private String groupCode;

        /*@Column(name = "channel", nullable = false, length = 20)
        @Enumerated(EnumType.STRING)
        private Channel channel;*/
    }
}
