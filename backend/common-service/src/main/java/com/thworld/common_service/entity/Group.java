package com.thworld.common_service.entity;

import com.thworld.common_service.auditor.Auditable;
import com.thworld.common_service.auditor.EntityAuditListener;
import com.thworld.common_service.converter.ActiveStatusConverter;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Entity for groups table - Groups Table (Quản lý nhóm NSD)
 */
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

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Convert(converter = ActiveStatusConverter.class)
    @Column(name = "status", length = 20)
    @Builder.Default
    private ActiveStatus status = ActiveStatus.ACTIVE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "created_by", nullable = false, updatable = false)
    @Builder.Default
    private String createdBy = "system";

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
    private List<RoleWfFuncPermission> roleWfFuncPermissions;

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

    public List<WfFunction> getWfFunctions() {
        if (roleWfFuncPermissions == null) {
            return List.of();
        }
        return roleWfFuncPermissions.stream()
                .map(RoleWfFuncPermission::getWfFunction)
                .collect(Collectors.toList());
    }

}
