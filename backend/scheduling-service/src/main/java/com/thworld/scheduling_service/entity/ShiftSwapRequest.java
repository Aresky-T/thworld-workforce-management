package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import com.thworld.scheduling_service.enumerate.ShiftSwapType;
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
@Table(name = "shift_swap_requests")
public class ShiftSwapRequest extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "requester_id", nullable = false)
    private UUID requesterId;

    @Column(name = "target_id")
    private UUID targetId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_assignment_id", nullable = false)
    private ScheduleAssignment requesterAssignment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_assignment_id")
    private ScheduleAssignment targetAssignment;

    @Column(name = "swap_type", nullable = false, length = 20)
    private ShiftSwapType swapType;

    @Column(name = "status", nullable = false, length = 20)
    private ShiftSwapStatus status;

    @Column(name = "desired_shift_id")
    private UUID desiredShiftId;

    @Column(name = "desired_work_date")
    private LocalDate desiredWorkDate;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    /*@Column(name = "target_approved_status", nullable = false, length = 20)
    private ApproveStatus targetApprovedStatus;*/

    /*@Column(name = "manager_approved_status", nullable = false, length = 20)
    private ApproveStatus managerApprovedStatus;*/

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "accepted_at")
    private LocalDateTime acceptedAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Version
    @Column(name = "version")
    private Integer version;
}
