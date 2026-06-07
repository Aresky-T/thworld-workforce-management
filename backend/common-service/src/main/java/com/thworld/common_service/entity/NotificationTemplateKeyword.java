package com.thworld.common_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "notification_template_keywords")
public class NotificationTemplateKeyword {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "template_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_template_keywords_template")
    )
    private NotificationTemplate template;

    @Column(name = "keyword", nullable = false, length = 50)
    private String keyword;

    @Column(name = "description")
    private String description;
}
