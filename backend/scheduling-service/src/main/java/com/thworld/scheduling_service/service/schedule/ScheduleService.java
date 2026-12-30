package com.thworld.scheduling_service.service.schedule;

import com.thworld.scheduling_service.dto.schedule.ScheduleUpdateForm;
import com.thworld.scheduling_service.dto.schedule.StaffMonthlyWorkingHoursResponse;
import com.thworld.scheduling_service.entity.Schedule;
import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScheduleService {

    ScheduleStatus getStatus(UUID branchId, LocalDate weekStart);

    Optional<Schedule> findById(UUID scheduleId);

    Optional<Schedule> getByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart);

    List<ScheduleAssignment> getByStaffIdAndDateRange(UUID staffId, LocalDate fromDate, LocalDate toDate);

    StaffMonthlyWorkingHoursResponse getMonthlyWorkingHours(UUID staffId, int year);

    Schedule publishScheduleById(UUID scheduleId, UUID managerId);

    Schedule update(UUID scheduleId, UUID managerId, ScheduleUpdateForm form);

    void delete(UUID uuid);
}
