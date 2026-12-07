package com.thworld.auth_service.entity;

import com.thworld.auth_service.converter.ActiveStatusConverter;
import com.thworld.auth_service.entity.auditor.Auditable;
import com.thworld.auth_service.entity.auditor.EntityAuditListener;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "groups")
@EntityListeners(EntityAuditListener.class)
public class Group implements Serializable, Auditable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 100, nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Builder.Default
    @Column(name = "full_access_api", nullable = false)
    private Boolean fullAccessApi = Boolean.FALSE;

    @Builder.Default
    @Column(name = "full_access_view", nullable = false)
    private Boolean fullAccessView = Boolean.FALSE;

    @Builder.Default
    @Column(name = "enable_staff_queries", nullable = false)
    private Boolean enableStaffQueries = Boolean.FALSE;

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Convert(converter = ActiveStatusConverter.class)
    @Column(name = "status", length = 20)
    @Builder.Default
    private ActiveStatus status = ActiveStatus.ACTIVE;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "created_by", nullable = false, updatable = false)
    private String createdBy;

    @Column(name = "modified_at")
    private LocalDateTime modifiedAt;

    @Column(name = "modified_by")
    private String modifiedBy;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "group", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<UserGroupMapping> userGroupMappings;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "group", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RoleApiPermission> roleApiPermissions;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "group", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RoleViewFuncPermission> roleViewFuncPermissions;

    public List<User> getUsers() {
        if (userGroupMappings == null) {
            return List.of();
        }
        return userGroupMappings.stream()
                .map(UserGroupMapping::getUser)
                .collect(Collectors.toList());
    }

    public List<ApiConnection> getApiConnections() {
        if (roleApiPermissions == null) {
            return List.of();
        }
        return roleApiPermissions.stream()
                .map(RoleApiPermission::getApiConnection)
                .collect(Collectors.toList());
    }

    public List<ViewFunction> getViewFunctions() {
        if (roleViewFuncPermissions == null) {
            return List.of();
        }
        return roleViewFuncPermissions.stream()
                .map(RoleViewFuncPermission::getViewFunction)
                .collect(Collectors.toList());
    }
}
