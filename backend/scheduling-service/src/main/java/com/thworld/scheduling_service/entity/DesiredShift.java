package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "desired_shifts")
public class DesiredShift extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "staff_id", nullable = false)
    private UUID staffId;

    @Column(name = "shift_id", nullable = false)
    private UUID shiftId;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    /*@Column(name = "schedule_week")
    private LocalDate scheduleWeek;

    @Column(name = "priority", nullable = false)
    private Integer priority;*/

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "approve_status", nullable = false, length = 50)
    private ApproveStatus approveStatus;

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

}
