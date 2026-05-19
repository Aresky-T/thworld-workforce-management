package com.thworld.common_service.entity;

import com.thworld.common_service.entity.auditor.AuditableEntity;
import com.thworld.common_service.enumerate.ContractStatus;
import com.thworld.common_service.enumerate.ContractType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

/**
 * Entity for staff_contracts table (Bảng hợp đồng lao động của nhân viên)
 */
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(name = "staff_contracts")
public class StaffContract extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "staff_id", nullable = false, referencedColumnName = "id")
    private Staff staff;

    @Column(name = "contract_number", nullable = false)
    private String contractNumber;

    @Column(name = "contract_type", length = 50, nullable = false)
    private ContractType contractType;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to", nullable = false)
    private LocalDate effectiveTo;

    @Column(name = "max_hours_per_week", precision = 5, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal maxHoursPerWeek = new BigDecimal("40");

    @Column(name = "min_hours_per_week", precision = 5, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal minHoursPerWeek = new BigDecimal("0");

    @Column(name = "status", length = 50, nullable = false)
    private ContractStatus status;

    public boolean isActive () {
        return Objects.equals(ContractStatus.ACTIVE, status);
    }
}
