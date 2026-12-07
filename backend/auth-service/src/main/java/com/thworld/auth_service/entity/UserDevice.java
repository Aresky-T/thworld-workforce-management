package com.thworld.auth_service.entity;

import com.thworld.auth_service.converter.DeviceTypeConverter;
import com.thworld.auth_service.enumerate.DeviceType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_device", uniqueConstraints = {
        @UniqueConstraint(name = "uk_user_device_user_id_device_id", columnNames = {"user_id", "device_id"})
})
public class UserDevice implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id")
    private UUID id;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "device_id", length = 100, nullable = false)
    private String deviceId;

    @Column(name = "device_name", length = 150)
    private String deviceName;

    @Builder.Default
    @Column(name = "is_custom_name", nullable = false)
    private Boolean isCustomName = false;

    @Builder.Default
    @Convert(converter = DeviceTypeConverter.class)
    @Column(name = "device_type", length = 30, nullable = false)
    private DeviceType deviceType = DeviceType.UNKNOWN;

    @Column(name = "browser", length = 100)
    private String browser;

    @Column(name = "os", length = 100)
    private String os;

    @Column(name = "last_ip", length = 100)
    private String lastIp;

    @Column(name = "user_agent", length = 1000)
    private String userAgent;

    @Column(name = "fingerprint", length = 128)
    private String fingerprint;

    @Builder.Default
    @Column(name = "is_trusted", nullable = false)
    private Boolean isTrusted = false;

    @Builder.Default
    @Column(name = "is_blocked", nullable = false)
    private Boolean isBlocked = false;

    @Column(name = "first_login_at", nullable = false)
    private LocalDateTime firstLoginAt;

    @Column(name = "last_active_at", nullable = false)
    private LocalDateTime lastActiveAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "modified_at")
    private LocalDateTime modifiedAt;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "device", fetch = FetchType.LAZY)
    private List<UserSession> sessions;
}
