package com.thworld.auth_service.entity;

import com.thworld.auth_service.entity.auditor.Auditable;
import com.thworld.auth_service.entity.auditor.EntityAuditListener;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import com.thworld.auth_service.enumerate.ViewFunctionType;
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
@Table(name = "view_functions")
@EntityListeners(EntityAuditListener.class)
public class ViewFunction implements Serializable, Auditable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 100, unique = true, nullable = false)
    private String code;

    @Column(name = "name_vi", nullable = false)
    private String nameVi;

    @Column(name = "name_en", nullable = false)
    private String nameEn;

    @Column(name = "title_vi")
    private String titleVi;

    @Column(name = "title_en")
    private String titleEn;

    @Column(name = "route_path")
    private String routePath;

    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private ViewFunctionStatus status = ViewFunctionStatus.ACTIVE;

    @Column(name = "access_level", length = 50, nullable = false)
    @Builder.Default
    private AccessLevel accessLevel = AccessLevel.PUBLIC;

    @Column(name = "description", length = 300)
    private String description;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private ViewFunction parent;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "parent", fetch = FetchType.LAZY)
    @OrderBy("sortOrder ASC")
    private List<ViewFunction> children;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "portal_id")
    private Portal portal;

    @Column(name = "icon", length = 100)
    private String icon;

    @Column(name = "sort_order")
    private Integer sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "func_type", length = 50)
    @Builder.Default
    private ViewFunctionType funcType = ViewFunctionType.MENU_ITEM;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "viewFunction", fetch = FetchType.LAZY)
    private List<RoleViewFuncPermission> roleViewFuncPermissions;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "created_by", nullable = false, updatable = false)
    private String createdBy;

    @Column(name = "modified_at")
    private LocalDateTime modifiedAt;

    @Column(name = "modified_by")
    private String modifiedBy;
}
