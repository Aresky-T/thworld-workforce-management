package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.enumerate.ActiveStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface ScheduleRequirementRepository
        extends JpaRepository<ScheduleRequirement, UUID>,
        JpaSpecificationExecutor<ScheduleRequirement> {
    List<ScheduleRequirement> findAllByBranchId(UUID branchId);
    List<ScheduleRequirement> findAllByZoneIdInAndShiftIdIn(Collection<UUID> zoneIds, Collection<UUID> shiftIds);

    @Query(value = """
        select sr from ScheduleRequirement sr
                where sr.branchId = ?1 and sr.effectDate <= ?2
                and (sr.expiryDate is null or sr.expiryDate >= ?3)
                and sr.activeStatus = ?4
        """)
    List<ScheduleRequirement> findAllEffectiveByBranchId(UUID branchId, LocalDate effectDate, LocalDate expiryDate, ActiveStatus activeStatus);

    boolean existsByBranchIdAndCode(UUID branchId, String code);
}
