package com.thworld.auth_service.entity;

import com.thworld.auth_service.converter.ActiveStatusConverter;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "view_functions")
public class ViewFunction implements Serializable {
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

    @Column(name = "detail_url", nullable = false)
    private String detailUrl;

    @Convert(converter = ActiveStatusConverter.class)
    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private ActiveStatus status = ActiveStatus.ACTIVE;

    @Column(name = "description", length = 300)
    private String description;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "viewFunction", fetch = FetchType.LAZY)
    private List<RoleViewFuncPermission> roleWfFuncPermissions;
}
