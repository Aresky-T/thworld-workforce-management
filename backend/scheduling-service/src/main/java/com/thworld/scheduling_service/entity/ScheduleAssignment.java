package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "schedule_assignments")
public class ScheduleAssignment extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_id", nullable = false)
    private Schedule schedule;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requirement_id")
    private ScheduleRequirement requirement;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Column(name = "shift_id", nullable = false)
    private UUID shiftId;

    @Column(name = "zone_id")
    private UUID zoneId;

    @Column(name = "staff_id", nullable = false)
    private UUID staffId;

    @Column(name = "actual_start")
    private LocalTime actualStart;

    @Column(name = "actual_end")
    private LocalTime actualEnd;

    @Column(name = "auto_assigned")
    private Boolean autoAssigned;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

}
