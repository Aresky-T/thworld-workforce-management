package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ScheduleAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ScheduleAssignmentRepository extends JpaRepository<ScheduleAssignment, UUID> {

    List<ScheduleAssignment> findByScheduleId(UUID scheduleId);

    List<ScheduleAssignment> findByStaffId(UUID staffId);

    List<ScheduleAssignment> findByWorkDate(LocalDate workDate);

    List<ScheduleAssignment> findByZoneId(UUID zoneId);

    Optional<ScheduleAssignment> findByScheduleIdAndStaffIdAndShiftIdAndWorkDate(
            UUID scheduleId, UUID staffId, UUID shiftId, LocalDate workDate);

    List<ScheduleAssignment> findByScheduleIdAndWorkDate(UUID scheduleId, LocalDate workDate);

    List<ScheduleAssignment> findByStaffIdAndWorkDate(UUID staffId, LocalDate workDate);
}
