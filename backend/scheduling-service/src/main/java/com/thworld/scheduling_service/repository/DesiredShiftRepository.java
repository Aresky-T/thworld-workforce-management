package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DesiredShiftRepository extends JpaRepository<DesiredShift, UUID>, JpaSpecificationExecutor<DesiredShift> {

    @Modifying(clearAutomatically = true)
    @Query("""
                update DesiredShift e
                    set e.approveStatus = :newStatus,
                        e.approvedBy = :approvedBy,
                        e.approvedAt = :approvedAt,
                        e.modifiedBy = :approvedBy,
                        e.modifiedAt = :approvedAt
                    where e.id = :requestId
                        and e.approveStatus = :currentStatus
            """)
    int updateApproveStatus(
            UUID requestId,
            ApproveStatus currentStatus, ApproveStatus newStatus,
            String approvedBy, LocalDateTime approvedAt
    );

    List<DesiredShift> findByStaffId(UUID staffId);

    List<DesiredShift> findByShiftId(UUID shiftId);

    Optional<DesiredShift> findByStaffIdAndShiftIdAndWorkDate(UUID staffId, UUID shiftId, LocalDate workDate);

    List<DesiredShift> findAllByBranchIdAndWorkDateBetweenAndApproveStatus
            (UUID branchId, LocalDate workDateFrom, LocalDate workDateTo, ApproveStatus approveStatus);

    List<DesiredShift> findAllByBranchIdAndWorkDateBetween
            (UUID branchId, LocalDate workDateFrom, LocalDate workDateTo);

    List<DesiredShift> findAllByStaffIdAndWorkDateBetweenAndApproveStatus(
            UUID staffId, LocalDate workDateFrom, LocalDate workDateTo, ApproveStatus approveStatus);

    List<DesiredShift> findAllByStaffIdInAndWorkDateBetweenAndApproveStatus(
            Collection<UUID> staffIds, LocalDate workDateFrom, LocalDate workDateTo, ApproveStatus approveStatus);

    @Query("""
        select case when count(e) > 0 then true else false end
            from DesiredShift e where e.staffId = :staffId and e.shiftId = :shiftId
                and e.workDate = :workDate and e.approveStatus in :approveStatuses
    """)
    boolean existsRequest(UUID staffId, UUID shiftId, LocalDate workDate, Collection<ApproveStatus> approveStatuses);
}
