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
@Table(name = "user_group_mapping")
public class UserGroupMapping implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Embeddable
    @Data
    @Builder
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
    @JoinColumn(name = "user_id", referencedColumnName = "id", insertable = false, updatable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", referencedColumnName = "id", insertable = false, updatable = false)
    private Group group;
}
