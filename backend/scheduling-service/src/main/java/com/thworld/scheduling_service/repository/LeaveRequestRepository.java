package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.LeaveRequest;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, UUID>, JpaSpecificationExecutor<LeaveRequest> {

    @Modifying(clearAutomatically = true)
    @Query("""
        update LeaveRequest e
            set e.approveStatus = :newStatus,
                e.approvedAt = :approvedAt,
                e.approvedBy = :approvedBy,
                e.modifiedAt = :approvedAt,
                e.modifiedBy = :approvedBy
            where e.id = :requestId
                and e.approveStatus = :currentStatus
    """)
    int updateApproveStatus(
            UUID requestId,
            ApproveStatus currentStatus, ApproveStatus newStatus,
            String approvedBy, LocalDateTime approvedAt
    );

    Optional<LeaveRequest> findByStaffIdAndShiftIdAndShiftDate(
            UUID staffId, UUID shiftId, LocalDate shiftDate);

    List<LeaveRequest> findByStaffId(UUID staffId);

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

    @Query("""
        select case when count(e) > 0 then true else false end
            from LeaveRequest e where e.staffId = :staffId
                and e.startDate is not null and e.endDate is not null
                and e.startDate = :startDate and e.endDate = :endDate
                and e.approveStatus in :approveStatuses
    """)
    boolean existsDailyRequest(UUID staffId, LocalDate startDate, LocalDate endDate, Collection<ApproveStatus> approveStatuses);

    @Query("""
        select case when count(e) > 0 then true else false end
            from LeaveRequest e where e.staffId = :staffId
                and e.shiftId is not null and e.shiftDate is not null
                and e.shiftId = :shiftId and e.shiftDate = :shiftDate
                and e.approveStatus in :approveStatuses
    """)
    boolean existsShiftRequest(UUID staffId, UUID shiftId, LocalDate shiftDate, Collection<ApproveStatus> approveStatuses);
}
