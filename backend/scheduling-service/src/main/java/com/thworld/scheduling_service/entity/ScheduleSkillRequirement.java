package com.thworld.scheduling_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "schedule_skill_requirements")
public class ScheduleSkillRequirement implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requirement_id", nullable = false)
    private ScheduleRequirement requirement;

    @Column(name = "skill_id", nullable = false)
    private UUID skillId;

    @Column(name = "mandatory", nullable = false)
    private Boolean mandatory;

    public UUID getShiftId() {
        return requirement == null ? null : requirement.getShiftId();
    }

    public UUID getZoneId() {
        return requirement == null ? null : requirement.getZoneId();
    }
}
