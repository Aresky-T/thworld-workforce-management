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
@Table(name = "role_view_func_permission")
public class RoleViewFuncPermission implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleViewFuncPermissionId implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;

        @Column(name = "group_id", columnDefinition = "uuid")
        private UUID groupId;

        @Column(name = "view_func_id", columnDefinition = "uuid")
        private UUID viewFuncId;
    }

    @EmbeddedId
    private RoleViewFuncPermissionId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", nullable = false, insertable = false, updatable = false)
    private Group group;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "view_func_id", nullable = false, insertable = false, updatable = false)
    private ViewFunction viewFunction;
}
