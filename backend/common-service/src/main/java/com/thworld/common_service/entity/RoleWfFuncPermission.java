package com.thworld.common_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

/**
 * Entity for role_wf_func_permission table - Role Permissions Mapping (Phân quyền view chức năng cho nhóm NSD)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "role_wf_func_permission",
        uniqueConstraints = {
            @UniqueConstraint(name = "uk_role_wf_func_permission", columnNames = {"group_id", "wf_func_id"})
        })
public class RoleWfFuncPermission implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoleWfFuncPermissionId implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;
        @Column(name = "group_id", columnDefinition = "uuid")
        private UUID groupId;

        @Column(name = "wf_func_id", columnDefinition = "uuid")
        private UUID wfFuncId;
    }

    @EmbeddedId
    private RoleWfFuncPermissionId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_role_api_permission_on_group_id"))
    private Group group;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "wf_func_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_role_api_permission_on_wf_func_id"))
    private WfFunction wfFunction;

}
