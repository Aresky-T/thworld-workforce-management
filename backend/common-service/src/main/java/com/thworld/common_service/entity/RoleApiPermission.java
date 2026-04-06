package com.thworld.common_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

/**
 * Entity for role_api_permission table - Role Permissions Mapping (Phân quyền api cho nhóm NSD)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "role_api_permission",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_role_api_permission", columnNames = {"group_id", "api_connection_id"})
        })
public class RoleApiPermission implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleApiPermissionId implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;
        @Column(name = "group_id", columnDefinition = "uuid")
        private UUID groupId;

        @Column(name = "api_connection_id", columnDefinition = "uuid")
        private UUID apiConnectionId;
    }

    @EmbeddedId
    private RoleApiPermissionId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_role_api_permission_on_group_id"))
    private Group group;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "api_connection_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_role_api_permission_on_api_connection_id"))
    private ApiConnection apiConnection;

}
