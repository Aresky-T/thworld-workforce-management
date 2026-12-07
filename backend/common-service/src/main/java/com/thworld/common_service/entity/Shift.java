package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.ShiftType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.UUID;

/**
 * Entity for shifts table (Danh mục Ca làm việc)
 */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "shifts",  uniqueConstraints = {
        @UniqueConstraint(name = "uk_shifts_code_branch", columnNames = {"code", "branch_id"})
})
public class Shift extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "code", length = 50, nullable = false)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "duration_hours", precision = 4, scale = 2, nullable = false)
    private BigDecimal durationHours;

    @Column(name = "shift_type", length = 50, nullable = false)
    private ShiftType shiftType;

    @Column(name = "break_minutes", nullable = false)
    private Integer breakMinutes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id", referencedColumnName = "id")
    private Branch branch;

    @Column(name = "color_code", length = 50, nullable = false)
    private String colorCode;

    @Column(name = "status", length = 50, nullable = false)
    private ActiveStatus status;

}
