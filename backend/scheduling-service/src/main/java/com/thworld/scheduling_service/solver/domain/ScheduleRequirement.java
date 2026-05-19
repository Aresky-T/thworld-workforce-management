package com.thworld.scheduling_service.solver.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.thworld.scheduling_service.enumerate.DayType;
import com.thworld.scheduling_service.enumerate.RequirementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties({"dbRequirement"})
public class ScheduleRequirement {
    private UUID id;
    private UUID zoneId;
    private UUID shiftId;
    private UUID positionId;
    private DayType dayType;
    private LocalDate specificDate;
    private Integer minStaffCount;
    private Integer priority;
    private RequirementType type;
    private List<SkillRequirement> skillRequirements;
    private com.thworld.scheduling_service.entity.ScheduleRequirement dbRequirement;

    /**
     * Tính specificity score dựa trên số trường non-null.
     * Trường có tính cụ thể hơn được trọng số cao hơn.
     * Score càng cao → requirement càng cụ thể → ưu tiên hơn.
     *
     * <p>Bitmask: specificDate(16) > dayType(8) > shiftId(4) > zoneId(2) > positionId(1)</p>
     */
    public int calculateSpecificity() {
        int score = 0;
        if (specificDate != null) score += 16; // bit 4 — cụ thể nhất
        if (dayType != null)      score += 8;  // bit 3
        if (shiftId != null)      score += 4;  // bit 2
        if (zoneId != null)       score += 2;  // bit 1
        if (positionId != null)   score += 1;  // bit 0
        return score;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        ScheduleRequirement that = (ScheduleRequirement) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}

