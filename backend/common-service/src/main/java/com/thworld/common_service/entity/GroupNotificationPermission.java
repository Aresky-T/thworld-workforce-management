package com.thworld.common_service.entity;

import com.thworld.common_service.enumerate.NotificationPermissionType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "group_notification_permissions", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_group_notification_permissions",
                columnNames = {"group_code", "template_id", "permission_type"}
        )
})
public class GroupNotificationPermission {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "group_code", nullable = false, length = 100)
    private String groupCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "template_id", nullable = false)
    private NotificationTemplate template;

    @Column(name = "permission_type", nullable = false, length = 50)
    private NotificationPermissionType permissionType;
}
