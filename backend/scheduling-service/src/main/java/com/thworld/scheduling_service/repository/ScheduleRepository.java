package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.Schedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ScheduleRepository extends JpaRepository<Schedule, UUID> {

    List<Schedule> findByBranchId(UUID branchId);

    Optional<Schedule> findByBranchIdAndWeekStartAndVersion(UUID branchId, LocalDate weekStart, Integer version);

    List<Schedule> findByWeekStartBetween(LocalDate startDate, LocalDate endDate);

    Optional<Schedule> findByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart);
}
