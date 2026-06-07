package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.DesiredShift;
import com.thworld.scheduling_service.enumerate.ApproveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DesiredShiftRepository extends JpaRepository<DesiredShift, UUID>, JpaSpecificationExecutor<DesiredShift> {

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
}
