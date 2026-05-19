package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.LocationLevel;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.util.UUID;

/**
 * Entity for locations table - Hierarchical Locations Table (Danh mục địa điểm đệ quy)
 */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "locations")
public class Location extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "name_vn", nullable = false)
    private String nameVn;

    @Column(name = "name_en", nullable = false)
    private String nameEn;

    @Column(name = "name_normalized", nullable = false)
    private String nameNormalized;

    @Column(name = "level", length = 50, nullable = false)
    private LocationLevel level;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id", referencedColumnName = "id")
    private Location parent;
}
