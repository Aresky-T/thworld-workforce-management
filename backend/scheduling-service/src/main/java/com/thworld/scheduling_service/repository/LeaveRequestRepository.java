package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID>, JpaSpecificationExecutor<LeaveRequest> {

    List<LeaveRequest> findByStaffId(UUID staffId);

    Optional<LeaveRequest> findByStaffIdAndShiftIdAndShiftDate(
            UUID staffId, UUID shiftId, LocalDate shiftDate);

    List<LeaveRequest> findByShiftId(UUID shiftId);

    List<LeaveRequest> findAllByStaffIdInAndApproveStatus(Collection<UUID> staffIds, ApproveStatus approveStatus);

    @Query(value = """
        select e from LeaveRequest e
            where e.staffId in :staffIds
            and e.startDate is not null and e.endDate is not null
            and e.startDate <= :weekEnd and e.endDate >= :weekStart
            and e.approveStatus = :approveStatus
        """)
    List<LeaveRequest> findAllDailyRequestByStaffIdInWeek(
            @Param("staffIds") Collection<UUID> staffIds,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd,
            @Param("approveStatus") ApproveStatus approveStatus
    );

    @Query(value = """
        select e from LeaveRequest e
            where e.staffId in :staffIds
            and e.shiftDate is not null
            and e.shiftDate >= :weekStart and e.shiftDate <= :weekEnd
            and e.approveStatus = :approveStatus
        """)
    List<LeaveRequest> findAllShiftRequestByStaffIdInWeek(
            @Param("staffIds") Collection<UUID> staffIds,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd,
            @Param("approveStatus") ApproveStatus approveStatus
    );

    @Query(value = """
        select e from LeaveRequest e where e.branchId = :branchId
            and ((
                    e.shiftDate is not null
                    and e.shiftDate between :weekStart and :weekEnd
                ) or (
                    e.startDate is not null and e.endDate is not null
                    and e.startDate <= :weekEnd and e.endDate >= :weekStart
                ))
        """)
    List<LeaveRequest> findAllByBranchId(
            @Param("branchId") UUID branchId,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd
    );
}
