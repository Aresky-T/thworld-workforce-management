package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.util.Objects;
import java.util.UUID;

/**
 * Entity for skills table (Danh mục Kỹ năng)
 */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "skills")
public class Skill extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 50, nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "status", length = 50, nullable = false)
    private ActiveStatus status;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    public boolean isActive() {
        return Objects.equals(ActiveStatus.ACTIVE, status);
    }
}
