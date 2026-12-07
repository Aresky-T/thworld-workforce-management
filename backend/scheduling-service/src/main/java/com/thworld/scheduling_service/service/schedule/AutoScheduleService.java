package com.thworld.scheduling_service.service.schedule;

import ai.timefold.solver.core.api.score.Score;
import ai.timefold.solver.core.api.score.analysis.ScoreAnalysis;
import ai.timefold.solver.core.api.score.buildin.hardsoft.HardSoftScore;
import ai.timefold.solver.core.api.solver.ScoreAnalysisFetchPolicy;
import ai.timefold.solver.core.api.solver.SolverStatus;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleRequest;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleResponse;
import com.thworld.scheduling_service.solver.domain.SchedulePlan;

import java.util.Collection;

public interface AutoScheduleService <S extends Score<S>> {
    AutoScheduleResponse startGeneratingSchedule(AutoScheduleRequest request);
    SchedulePlan getScheduleAndCheckForExceptions(String jobId);
    void terminateEarly(String jobId);
    SolverStatus getJobStatus(String jobId);
    Collection<String> getAllJobIds();
    void deleteJob(String jobId);
    int clearJobs();

    void saveScheduleByJobId(String jobId);
    ScoreAnalysis<S> analyzeSchedule(SchedulePlan schedule);
    ScoreAnalysis<S> analyzeSchedule(SchedulePlan schedule, ScoreAnalysisFetchPolicy policy);
}
