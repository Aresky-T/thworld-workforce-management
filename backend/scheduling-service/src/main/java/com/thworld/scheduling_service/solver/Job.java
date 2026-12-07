package com.thworld.scheduling_service.solver;

import com.thworld.scheduling_service.solver.domain.SchedulePlan;

import java.time.Instant;

public record Job(SchedulePlan schedule, Throwable exception, Instant updatedAt) {

    public static Job ofSchedule(SchedulePlan schedule) {
        return new Job(schedule, null, Instant.now());
    }

    public static Job ofException(Throwable error) {
        return new Job(null, error, Instant.now());
    }
}
