package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ScheduleAssignment;
import com.thworld.scheduling_service.enumerate.ScheduleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    List<ScheduleAssignment> findByStaffIdAndIdNotAndWorkDate(UUID staffId, UUID excludeId, LocalDate workDate);

    List<ScheduleAssignment> findByStaffIdAndWorkDateBetween(UUID staffId, LocalDate fromDate, LocalDate toDate);

    Optional<ScheduleAssignment> findByStaffIdAndShiftIdAndWorkDate(UUID staffId, UUID shiftId, LocalDate workDate);

    @Query(value = """
        select sa from ScheduleAssignment sa join fetch sa.schedule s
            where sa.staffId = :staffId
                and s.status = :status
                and sa.workDate between :fromDate and :toDate
        """)
    List<ScheduleAssignment> findPublishedScheduleByStaffId(
            @Param("staffId") UUID staffId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("status") ScheduleStatus status
    );

    @Query(value = """
        select sa from ScheduleAssignment sa join sa.schedule s
            where sa.staffId = :staffId
                and s.status = :status
                and sa.workDate = :workDate
        """)
    boolean existsPublishedScheduleByStaffId(
            @Param("staffId") UUID staffId,
            @Param("workDate") LocalDate workDate,
            @Param("status") ScheduleStatus status
    );

    @Query("""
        select distinct function('date_part', 'year', sa.workDate)
        from ScheduleAssignment sa
        join sa.schedule s
        where sa.staffId = :staffId
          and s.status = :status
        """)
    List<Double> findDistinctPublishedYearsByStaffId(
            @Param("staffId") UUID staffId,
            @Param("status") ScheduleStatus status
    );
}
