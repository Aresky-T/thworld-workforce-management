package com.thworld.scheduling_service.service.schedule;

import com.thworld.scheduling_service.dto.schedule.ScheduleCreateForm;
import com.thworld.scheduling_service.dto.schedule.ScheduleUpdateForm;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import com.thworld.scheduling_service.service.ICrudService;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface ScheduleService extends ICrudService<Schedule, UUID, ScheduleCreateForm, ScheduleUpdateForm> {
    //    List<Schedule> findByBranchId(UUID branchId);
    //    Optional<Schedule> findByBranchIdAndWeekStartAndVersion(UUID branchId, LocalDate weekStart, Integer version);
    //    List<Schedule> findByBranchIdAndStatus(UUID branchId, ScheduleStatus status);
    //    List<Schedule> findByWeekStartBetween(LocalDate startDate, LocalDate endDate);
    //    List<Schedule> findByStatus(ScheduleStatus status);
    //    Schedule publish(UUID id, String publishedBy);

    ScheduleStatus getStatus(UUID branchId, LocalDate weekStart);

    Optional<Schedule> getByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart);
}
