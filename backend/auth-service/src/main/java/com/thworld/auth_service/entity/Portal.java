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

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "portals", uniqueConstraints = {
        @UniqueConstraint(name = "uk_portals_on_code", columnNames = "code")
})
@EntityListeners(EntityAuditListener.class)
public class Portal implements Serializable, Auditable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "code", length = 100, nullable = false)
    private String code;

    @Column(name = "name_vi", nullable = false)
    private String nameVi;

    @Column(name = "name_en", nullable = false)
    private String nameEn;

    @Column(name = "title_vi")
    private String titleVi;

    @Column(name = "title_en")
    private String titleEn;

    @Column(name = "icon", length = 100)
    private String icon;

    @Column(name = "base_path", nullable = false)
    private String basePath;

    @Column(name = "sort_order")
    private Integer sortOrder;

    @Column(name = "description")
    private String description;

    @Convert(converter = ActiveStatusConverter.class)
    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private ActiveStatus status = ActiveStatus.ACTIVE;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "portal", fetch = FetchType.LAZY)
    private List<ViewFunction> viewFunctions;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "created_by", nullable = false, updatable = false)
    private String createdBy;

    @Column(name = "modified_at")
    private LocalDateTime modifiedAt;

    @Column(name = "modified_by")
    private String modifiedBy;
}

