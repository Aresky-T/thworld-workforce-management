package com.thworld.auth_service.entity;

import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.ApiAccessLevel;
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
@Table(name = "api_connections")
public class ApiConnection implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "service", nullable = false, length = 100)
    private String service;

    @Column(name = "controller", nullable = false, length = 100)
    private String controller;

    @Column(name = "endpoint", nullable = false, unique = true)
    private String endpoint;

    @Column(name = "access_level", length = 20, nullable = false)
    private ApiAccessLevel accessLevel;

    @Column(name = "method", length = 50)
    private ApiMethod method;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "active_status", length = 50)
    private ActiveStatus activeStatus;

    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @OneToMany(mappedBy = "apiConnection", fetch = FetchType.LAZY)
    private List<RoleApiPermission> roleApiPermissions;

    public List<Group> getGroups() {
        if (roleApiPermissions == null) {
            roleApiPermissions = new ArrayList<>();
        };

        return roleApiPermissions.stream()
                .map(RoleApiPermission::getGroup)
                .toList();
    }
}
