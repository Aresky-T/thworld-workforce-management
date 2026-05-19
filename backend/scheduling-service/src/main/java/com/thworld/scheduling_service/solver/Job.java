package com.thworld.scheduling_service.solver;

import com.thworld.scheduling_service.solver.domain.SchedulePlan;

public record Job(SchedulePlan schedule, Throwable exception) {

    public static Job ofSchedule(SchedulePlan schedule) {
        return new Job(schedule, null);
    }

    public static Job ofException(Throwable error) {
        return new Job(null, error);
    }
}
