package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.io.Serial;
import java.util.List;
import java.util.UUID;

/**
 * Entity for branch table (Cơ sở vui chơi / Chi nhánh)
 */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@NamedEntityGraphs({
        @NamedEntityGraph(
                name = "Branch.withAllChilds",
                attributeNodes = {
                        @NamedAttributeNode("location"),
                        @NamedAttributeNode("zones"),
                        @NamedAttributeNode("shifts"),
                        @NamedAttributeNode("staffs")
                }
        ),
        @NamedEntityGraph(
                name = "Branch.withZonesShiftsStaffs",
                attributeNodes = {
                        @NamedAttributeNode("zones"),
                        @NamedAttributeNode("shifts"),
                        @NamedAttributeNode("staffs")
                }
        ),
        @NamedEntityGraph(name = "Branch.withLocation", attributeNodes = {@NamedAttributeNode("location")}),
        @NamedEntityGraph(name = "Branch.withStaffs", attributeNodes = {@NamedAttributeNode("staffs")}),
        @NamedEntityGraph(name = "Branch.withShifts", attributeNodes = {@NamedAttributeNode("shifts")})
})
@Table(name = "branch")
public class Branch extends AuditableEntity {

    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 100, nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "level", length = 50, nullable = false)
    private BranchLevel level;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id", referencedColumnName = "id")
    private Location location;

    @Column(name = "status", length = 50)
    private ActiveStatus status;

    @OneToMany(mappedBy = "branch", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Zone> zones;

    @OneToMany(mappedBy = "branch", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Shift> shifts;

    @OneToMany(mappedBy = "branch")
    private List<Staff> staffs;
}
