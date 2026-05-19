package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import com.thworld.scheduling_service.enumerate.ShiftSwapType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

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

    @Column(name = "requester_id", nullable = false)
    private UUID requesterId;

    @Column(name = "target_id", nullable = false)
    private UUID targetId;

    @Column(name = "requester_assignment_id", nullable = false)
    private UUID requesterAssignmentId;

    @Column(name = "target_assignment_id")
    private UUID targetAssignmentId;

    @Column(name = "swap_type", nullable = false, length = 20)
    private ShiftSwapType swapType;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "target_approved_status", nullable = false, length = 20)
    private ApproveStatus targetApprovedStatus;

    @Column(name = "manager_approved_status", nullable = false, length = 20)
    private ApproveStatus managerApprovedStatus;

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

}
