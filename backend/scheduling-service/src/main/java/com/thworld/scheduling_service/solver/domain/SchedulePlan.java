package com.thworld.scheduling_service.solver.domain;

import ai.timefold.solver.core.api.domain.solution.*;
import ai.timefold.solver.core.api.domain.valuerange.ValueRangeProvider;
import ai.timefold.solver.core.api.score.buildin.hardmediumsoft.HardMediumSoftScore;
import ai.timefold.solver.core.api.solver.SolverStatus;
import com.thworld.scheduling_service.solver.config.ScheduleConfig;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;
import java.util.List;

@PlanningSolution
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SchedulePlan implements Serializable {
    @Serial
    private static final long serialVersionUID = 1L;

    @ProblemFactCollectionProperty
    @ValueRangeProvider(id = "staffList")
    private List<Staff> staffList;

    @ProblemFactCollectionProperty
    private List<Shift> shiftList;

    @ProblemFactCollectionProperty
    private List<Zone> zoneList;

    @ProblemFactCollectionProperty
    private List<ScheduleRequirement> requirementList;

    @PlanningEntityCollectionProperty
    private List<ShiftAssignment> assignmentList;

    @ProblemFactProperty
    private ScheduleConfig config;

    // Type HardSoftScore (decimal) để phù hợp Constraint rules
    @PlanningScore
    private HardMediumSoftScore score;

    private SolverStatus solverStatus;
}
