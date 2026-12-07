package com.thworld.auth_service.entity;

import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ApiMethod;
import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "api_connections", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_api_connections_service_controller_endpoint_method",
                columnNames = {"service", "controller", "endpoint", "method"}
        )
})
public class ApiConnection implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "service", nullable = false)
    private String service;

    @Column(name = "controller", nullable = false)
    private String controller;

    @Column(name = "endpoint", nullable = false)
    private String endpoint;

    @Column(name = "access_level", nullable = false)
    private AccessLevel accessLevel;

    @Column(name = "method")
    private ApiMethod method;

    @Column(name = "description")
    private String description;

    @Column(name = "active_status")
    private ActiveStatus activeStatus;

    @Builder.Default
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "apiConnection", fetch = FetchType.LAZY)
    private List<RoleApiPermission> roleApiPermissions = new ArrayList<>();

    public List<Group> getGroups() {
        if (roleApiPermissions == null) {
            roleApiPermissions = new ArrayList<>();
        }

        return roleApiPermissions.stream()
                .map(RoleApiPermission::getGroup)
                .toList();
    }
}
