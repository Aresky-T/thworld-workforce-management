package com.thworld.scheduling_service.service.schedule;

import ai.timefold.solver.core.api.score.analysis.ScoreAnalysis;
import ai.timefold.solver.core.api.score.buildin.hardsoft.HardSoftScore;
import ai.timefold.solver.core.api.solver.ScoreAnalysisFetchPolicy;
import ai.timefold.solver.core.api.solver.SolverStatus;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleRequest;
import com.thworld.scheduling_service.dto.schedule.AutoScheduleResponse;
import com.thworld.scheduling_service.solver.domain.SchedulePlan;

import java.util.Collection;

public interface AutoScheduleService {
    AutoScheduleResponse startGeneratingSchedule(AutoScheduleRequest request);
    SchedulePlan getScheduleAndCheckForExceptions(String jobId);
    void terminateEarly(String jobId);
    SolverStatus getJobStatus(String jobId);
    Collection<String> getAllJobIds();
    int clearJobs();

    void saveScheduleByJobId(String jobId);
    ScoreAnalysis<HardSoftScore> analyzeSchedule(SchedulePlan schedule);
    ScoreAnalysis<HardSoftScore> analyzeSchedule(SchedulePlan schedule, ScoreAnalysisFetchPolicy policy);
}
