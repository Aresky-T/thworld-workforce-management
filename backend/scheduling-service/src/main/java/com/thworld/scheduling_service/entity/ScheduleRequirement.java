package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.RequirementType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@ToString
@Entity
@Table(name = "schedule_requirements")
public class ScheduleRequirement extends AuditableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false)
    private UUID id;

    @Column(name = "code", nullable = false)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "type", length = 50)
    private RequirementType type;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "zone_id")
    private UUID zoneId;

    @Column(name = "shift_id")
    private UUID shiftId;

    @Column(name = "position_id")
    private UUID positionId;

    @Column(name = "day_type", length = 50)
    private DayType dayType;

    @Column(name = "specific_date")
    private LocalDate specificDate;

    @Column(name = "priority", nullable = false)
    private Integer priority;

    @Column(name = "min_staff_count", nullable = false)
    private Integer minStaffCount;

    @Column(name = "active_status", nullable = false)
    private ActiveStatus activeStatus;

    @Column(name = "effect_date", nullable = false)
    private LocalDate effectDate;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "description")
    private String description;

    @OneToMany(mappedBy = "requirement", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ScheduleSkillRequirement> skillRequirements;
}
