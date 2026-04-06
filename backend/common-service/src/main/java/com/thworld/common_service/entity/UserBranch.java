package com.thworld.common_service.entity;

import com.thworld.common_service.auditor.Auditable;
import com.thworld.common_service.auditor.EntityAuditListener;
import com.thworld.common_service.converter.ActiveStatusConverter;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Entity for user_branch table - Facilities Table (Cơ sở vui chơi / Chi nhánh)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_branch")
@EntityListeners(EntityAuditListener.class)
public class UserBranch implements Serializable, Auditable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 100, unique = true, nullable = false)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "level", length = 50, nullable = false)
    private BranchLevel level;

    @Convert(converter = ActiveStatusConverter.class)
    @Column(name = "status", length = 50)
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id", referencedColumnName = "id", foreignKey = @ForeignKey(name = "fk_user_branch_on_location_id"))
    private Location location;

    @OneToMany(mappedBy = "branch")
    private List<User> users;

}
