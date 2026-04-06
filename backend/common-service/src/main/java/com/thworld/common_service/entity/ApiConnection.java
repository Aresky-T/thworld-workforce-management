package com.thworld.common_service.entity;

import com.thworld.common_service.enumerate.ApiAccessLevel;
import com.thworld.common_service.enumerate.ApiMethod;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;
import java.util.UUID;

/**
 * Entity for api_connections table - API Connection Table (Danh mục API)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "api_connections")
public class ApiConnection implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "endpoint", nullable = false, unique = true)
    private String endpoint;

    @Column(name = "access_level", length = 20, nullable = false)
    private ApiAccessLevel accessLevel;

    @Column(name = "method", length = 50)
    private ApiMethod method;

    @Column(name = "description", length = 500)
    private String description;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "apiConnection", fetch = FetchType.LAZY)
    private List<RoleApiPermission> roleApiPermissions;

}
