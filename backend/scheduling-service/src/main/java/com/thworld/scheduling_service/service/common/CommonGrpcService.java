package com.thworld.scheduling_service.service.common;

import com.thworld.grpc.entity.v1.*;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface CommonGrpcService {

    Branch getBranchById(UUID id, boolean withStaffs, boolean withShifts, boolean withZone);

    Branch getBranchByCode(String branchCode);

    Branch getBranchByCode(String branchCode, boolean withStaffs, boolean withShifts, boolean withZone);

    Staff getStaffById(UUID staffId, boolean withPosition, boolean withContract, boolean withSkills);

    Staff getStaffByAccountId(UUID accountId, boolean withPosition, boolean withContract, boolean withSkills);

    Shift getShiftById(UUID shiftId);

    Shift getShiftByCode(String shiftCode);

    Zone getZoneById(UUID zoneId);

    Zone getZoneByCode(String zoneCode);

    Skill getSkillById(UUID skillId);

    Skill getSkillByCode(String skillCode);

    Position getPositionById(UUID positionId, boolean withSkills);

    Position getPositionByCode(String positionCode, boolean withSkills);

    List<Staff> getStaffsByIds(Set<UUID> ids, boolean withPosition, boolean withContract, boolean withSkills);

    List<Staff> getStaffsByCodes(List<String> codes, boolean withPosition, boolean withContract, boolean withSkills);

    List<Staff> getStaffsByBranchId(UUID branchId, boolean withPosition, boolean withContract, boolean withSkills);

    List<Staff> getStaffsByBranchId(UUID branchId);

    List<Shift> getShiftsByBranchId(UUID branchId);

    List<Zone> getZonesByBranchId(UUID branchId);

    List<Skill> getSkillsByIds(List<String> skillIds);

    List<Skill> getSkillsByCodes(List<String> skillCodes);

    boolean existsBranchById(UUID branchId);

    boolean existsShiftById(UUID shiftId);

    boolean existsZoneById(UUID zoneId);

    void evictStaffById(UUID staffId);

    void evictStaffByAccountId(UUID accountId);

    void evictStaffsByBranchId(UUID branchId);

    void evictBranchById(UUID branchId);

    void evictBranchByCode(String branchCode);

    void evictAllStaffCaches();

    void evictAllBranchCaches();
}
