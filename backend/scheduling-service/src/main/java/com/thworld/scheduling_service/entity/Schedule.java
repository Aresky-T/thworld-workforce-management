package com.thworld.scheduling_service.entity;

import com.thworld.scheduling_service.entity.auditor.AuditableEntity;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "schedules")
public class Schedule extends AuditableEntity {

    @Id
    //@GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @Column(name = "branch_id", nullable = false)
    private UUID branchId;

    @Column(name = "schedule_name", nullable = false)
    private String scheduleName;

    @Column(name = "week_start", nullable = false)
    private LocalDate weekStart;

    @Column(name = "week_end", nullable = false)
    private LocalDate weekEnd;

    @Column(name = "status", nullable = false, length = 50)
    private ScheduleStatus status;

    @Version
    @Column(name = "version", nullable = false)
    @Builder.Default
    private Integer version = 1;

    @Column(name = "hard_score")
    @Builder.Default
    private Integer hardScore = 0;

    @Column(name = "medium_score")
    @Builder.Default
    private Integer mediumScore = 0;

    @Column(name = "soft_score")
    @Builder.Default
    private Integer softScore = 0;

    @Column(name = "algorithm_used", length = 100)
    private String algorithmUsed;

    @Column(name = "generation_time_ms")
    private Long generationTimeMs;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "published_by", length = 255)
    private String publishedBy;

    @Column(name = "notes")
    private String note;

    @OneToMany(mappedBy = "schedule", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ScheduleAssignment> assignments = new ArrayList<>();
}
