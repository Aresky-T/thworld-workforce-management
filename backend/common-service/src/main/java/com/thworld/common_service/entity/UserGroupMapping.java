package com.thworld.common_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

/**
 * Entity for user_group_mapping table - User Group Mapping (Gán NSD vào nhóm NSD)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_group_mapping",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_user_group_mapping", columnNames = {"user_id", "group_id"})
        })
public class UserGroupMapping implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserGroupMappingId implements Serializable {

        @Serial
        private static final long serialVersionUID = 1L;
        @Column(name = "user_id", columnDefinition = "uuid")
        private UUID userId;

        @Column(name = "group_id", columnDefinition = "uuid")
        private UUID groupId;
    }

    @EmbeddedId
    private UserGroupMappingId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_user_group_mapping_on_user_id"))
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", referencedColumnName = "id", insertable = false, updatable = false, foreignKey = @ForeignKey(name = "fk_user_group_mapping_on_group_id"))
    private Group group;

}
