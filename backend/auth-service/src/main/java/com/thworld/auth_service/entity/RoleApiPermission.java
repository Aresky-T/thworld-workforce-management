package com.thworld.auth_service.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "role_api_permission")
public class RoleApiPermission implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @Builder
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
    @JoinColumn(name = "group_id", referencedColumnName = "id", insertable = false, updatable = false)
    private Group group;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "api_connection_id", referencedColumnName = "id", insertable = false, updatable = false)
    private ApiConnection apiConnection;
}