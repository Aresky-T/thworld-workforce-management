package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.Schedule;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ScheduleRepository extends JpaRepository<Schedule, UUID> {

    @Lock(LockModeType.OPTIMISTIC_FORCE_INCREMENT)
    @Query("select e from Schedule e where e.id = :id")
    Optional<Schedule> findByIdForUpdate(@Param("id") UUID branchId);

    List<Schedule> findByBranchId(UUID branchId);

    Optional<Schedule> findByBranchIdAndWeekStartAndVersion(UUID branchId, LocalDate weekStart, Integer version);

    List<Schedule> findByWeekStartBetween(LocalDate startDate, LocalDate endDate);

    Optional<Schedule> findByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart);

    boolean existsByBranchIdAndWeekStart(UUID branchId, LocalDate weekStart);
}
