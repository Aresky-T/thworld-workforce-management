package com.thworld.scheduling_service.service.common;

import com.thworld.grpc.entity.v1.*;
import com.thworld.grpc.service.v1.branch.BranchServiceGrpc;
import com.thworld.grpc.service.v1.branch.GetBranchByCodeRequest;
import com.thworld.grpc.service.v1.branch.GetBranchByIdRequest;
import com.thworld.grpc.service.v1.position.GetPositionByCodeRequest;
import com.thworld.grpc.service.v1.position.GetPositionByIdRequest;
import com.thworld.grpc.service.v1.position.PositionResponse;
import com.thworld.grpc.service.v1.position.PositionServiceGrpc;
import com.thworld.grpc.service.v1.shift.GetShiftByCodeRequest;
import com.thworld.grpc.service.v1.shift.GetShiftByIdRequest;
import com.thworld.grpc.service.v1.shift.GetShiftsByBranchIdRequest;
import com.thworld.grpc.service.v1.shift.ShiftServiceGrpc;
import com.thworld.grpc.service.v1.skill.*;
import com.thworld.grpc.service.v1.staff.*;
import com.thworld.grpc.service.v1.zone.GetZoneByCodeRequest;
import com.thworld.grpc.service.v1.zone.GetZoneByIdRequest;
import com.thworld.grpc.service.v1.zone.GetZonesByBranchIdRequest;
import com.thworld.grpc.service.v1.zone.ZoneServiceGrpc;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.scheduling_service.config.GrpcConfig;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommonGrpcServiceImp implements CommonGrpcService {
    private final GrpcConfig grpcConfig;
    private ManagedChannel channel;
    //private Map<UUID, Branch> branchByIdMap;
    //private Map<UUID, Staff> staffByAccountIdMap;
    //private Map<UUID, Shift> shiftByIdMap;
    //private Map<UUID, Zone> zoneByIdMap;

    @PostConstruct
    public void init() {
        String host = grpcConfig.getCommonService().getHost();
        Integer port = grpcConfig.getCommonService().getPort();
        if (host != null && port != null) {
            this.channel = ManagedChannelBuilder.forAddress(host, port).usePlaintext().build();
            log.info("Common-Service grpc channel initialized.");
        }
        //this.branchByIdMap = new ConcurrentHashMap<>();
        //this.staffByAccountIdMap = new ConcurrentHashMap<>();
        //this.shiftByIdMap = new ConcurrentHashMap<>();
        //this.zoneByIdMap = new ConcurrentHashMap<>();
    }

    @PreDestroy
    public void destroy() {
        if (channel != null && !channel.isShutdown()) {
            channel.shutdown();
            log.info("Common-Service channel shutdown.");
        }
        //this.branchByIdMap.clear();
        //this.staffByAccountIdMap.clear();
        //this.shiftByIdMap.clear();
        //this.zoneByIdMap.clear();
    }

    @Override
    public Branch getBranchById(UUID id, boolean withStaffs, boolean withShifts, boolean withZone) {
        try {
            log.info("getBranchById from common-service started!");
            /*if (branchByIdMap.containsKey(id)) {
                log.info("Exist branch by id [{}] in branchByIdMap", id);
                return branchByIdMap.get(id);
            }*/
            GetBranchByIdRequest request = GetBranchByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(id.toString()).build())
                    .setWithStaffs(withStaffs)
                    .setWithShifts(withShifts)
                    .setWithZones(withZone)
                    .setWithLocation(false)
                    .build();
            var response = getBranchServiceBlockingStub().getBranchById(request);
            if (!response.hasBranch()) {
                log.error("getBranchById failed, response={}", response.getMessage());
                return null;
            }

            log.info("getBranchById from common-service success!");
            Branch branch = response.getBranch();
            //branchByIdMap.put(id, branch);
            return branch;
        } catch (Exception e) {
            log.error("getBranchById failed", e);
            return null;
        }
    }

    @Override
    public Branch getBranchByCode(String branchCode) {
        return getBranchByCode(branchCode,false,false,false);
    }

    @Override
    public Branch getBranchByCode(String branchCode, boolean withStaffs, boolean withShifts, boolean withZone) {
        try {
            log.info("getBranchByCode from common-service started!");
            GetBranchByCodeRequest request = GetBranchByCodeRequest.newBuilder()
                    .setCode(branchCode)
                    .setWithStaffs(withStaffs)
                    .setWithShifts(withShifts)
                    .setWithZones(withZone)
                    .setWithLocation(false)
                    .build();
            var response = getBranchServiceBlockingStub().getBranchByCode(request);
            if (!response.hasBranch()) {
                log.error("getBranchByCode failed, response={}", response.getMessage());
                return null;
            }

            log.info("getBranchByCode from common-service success!");
            return response.getBranch();
        } catch (Exception e) {
            log.error("getBranchByCode failed", e);
            return null;
        }
    }

    @Override
    public Staff getStaffById(UUID staffId, boolean withPosition, boolean withContract, boolean withSkills) {
        try {
            log.info("getStaffById from common-service started!");
            GetStaffByIdRequest request = GetStaffByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(staffId.toString()).build())
                    .setWithPosition(withPosition)
                    .setWithContract(withContract)
                    .setWithSkills(withSkills)
                    .build();
            var response = getStaffServiceBlockingStub().getStaffById(request);
            if (!response.hasStaff()) {
                log.error("getStaffById failed, response={}", response.getMessage());
                return null;
            }
            log.info("getStaffById from common-service success!");
            return response.getStaff();
        } catch (Exception e) {
            log.error("getStaffById failed", e);
            return null;
        }
    }

    @Override
    public Staff getStaffByAccountId(UUID accountId, boolean withPosition, boolean withContract, boolean withSkills) {
        try {
            log.info("getStaffByUserId from common-service started!");
            /*if (staffByAccountIdMap.containsKey(accountId)) {
                log.info("Exist staff by accountId [{}] in staffByAccountIdMap", accountId);
                return staffByAccountIdMap.get(accountId);
            }*/
            GetStaffByAccountIdRequest request = GetStaffByAccountIdRequest.newBuilder()
                    .setAccountId(Uuid.UUID.newBuilder().setValue(accountId.toString()).build())
                    .setWithPosition(true)
                    .setWithContract(withContract)
                    .setWithSkills(withSkills)
                    .build();
            var response = getStaffServiceBlockingStub().getStaffByAccountId(request);
            if (!response.getSuccess()) {
                log.error("getStaffByAccountId failed, response={}", response.getMessage());
                return null;
            }
            log.info("getStaffByUserId from common-service success!");
            Staff staff = response.getStaff();
            //staffByAccountIdMap.put(accountId, staff);
            return staff;
        } catch (Exception e) {
            log.error("getStaffByUserId failed", e);
            return null;
        }
    }

    @Override
    public List<Staff> getStaffsByBranchId(UUID branchId, boolean withPosition, boolean withContract, boolean withSkills) {
        try {
            log.info("getStaffsByBranchId from common-service start!");
            GetStaffsByBranchIdRequest request = GetStaffsByBranchIdRequest.newBuilder()
                    .setBranchId(Uuid.UUID.newBuilder().setValue(branchId.toString()).build())
                    .setWithPosition(withPosition)
                    .setWithContract(withContract)
                    .setWithSkills(withSkills)
                    .build();

            var response = getStaffServiceBlockingStub().getStaffsByBranchId(request);
            if (!response.getSuccess()) {
                log.error("getStaffsByBranchId failed, response={}", response.getMessage());
                return Collections.emptyList();
            }

            log.info("getStaffsByBranchId from common-service success!");
            return response.getStaffsList();
        } catch (Exception e) {
            log.error("getStaffsByBranchId failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Staff> getStaffsByBranchId(UUID branchId) {
        return getStaffsByBranchId(branchId, false, false, false);
    }

    @Override
    public List<Staff> getStaffsByIds(Set<UUID> ids, boolean withPosition, boolean withContract, boolean withSkills) {
        try {
            log.info("getStaffsByIds from common-service started!");
            Set<Uuid.UUID> protoIds = ids.stream()
                    .map(id -> Uuid.UUID.newBuilder().setValue(id.toString()).build())
                    .collect(Collectors.toSet());

            GetStaffsByIdListRequest request = GetStaffsByIdListRequest.newBuilder()
                    .addAllIds(protoIds)
                    .build();

            var response = getStaffServiceBlockingStub().getStaffsByIdList(request);
            if (!response.getSuccess()) {
                log.error("getStaffsByIds failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getStaffsByIds from common-service success!");
            return response.getStaffsList();
        } catch (Exception e) {
            log.error("getStaffsByIds failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Staff> getStaffsByCodes(List<String> codes, boolean withPosition, boolean withContract, boolean withSkills) {
        try {
            log.info("getStaffsByCodes from common-service started!");
            GetStaffsByCodeListRequest request = GetStaffsByCodeListRequest.newBuilder()
                    .addAllCodes(codes)
                    .build();
            var response = getStaffServiceBlockingStub().getStaffsByCodeList(request);
            if (!response.getSuccess()) {
                log.error("getStaffsByCodes failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getStaffsByCodes from common-service success!");
            return response.getStaffsList();
        } catch (Exception e) {
            log.error("getStaffsByCodes failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Shift> getShiftsByBranchId(UUID branchId) {
        try {
            log.info("getShiftsByBranchId from common-service started!");
            GetShiftsByBranchIdRequest request = GetShiftsByBranchIdRequest.newBuilder()
                    .setBranchId(Uuid.UUID.newBuilder().setValue(branchId.toString()).build())
                    .build();
            var response = getShiftServiceBlockingStub().getShiftsByBranchId(request);
            if (!response.getSuccess()) {
                log.error("getShiftsByBranchId failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getShiftsByBranchId from common-service success!");
            return response.getShiftList();
        } catch (Exception e) {
            log.error("getShiftsByBranchId failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Zone> getZonesByBranchId(UUID branchId) {
        try {
            log.info("getZonesByBranchId from common-service started!");
            GetZonesByBranchIdRequest request = GetZonesByBranchIdRequest.newBuilder()
                    .setBranchId(Uuid.UUID.newBuilder().setValue(branchId.toString()).build())
                    .build();
            var response = getZoneServiceBlockingStub().getZonesByBranchId(request);
            if (!response.getSuccess()) {
                log.error("getZonesByBranchId failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getZonesByBranchId from common-service success!");
            return response.getZonesList();
        } catch (Exception e) {
            log.error("getZonesByBranchId failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Skill> getSkillsByIds(List<String> skillIds) {
        try {
            log.info("getSkillsByIds from common-service started!");
            List<Uuid.UUID> protoIds = skillIds.stream()
                    .map(id -> Uuid.UUID.newBuilder().setValue(id).build())
                    .toList();
            GetSkillsByIdsRequest request = GetSkillsByIdsRequest.newBuilder()
                    .addAllIds(protoIds).build();
            var response = getSkillServiceBlockingStub().getSkillsByIds(request);
            if (!response.getSuccess()) {
                log.error("getSkillsByIds failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getSkillsByIds from common-service success!");
            return response.getSkillsList();
        } catch (Exception e) {
            log.error("getSkillsByIds failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<Skill> getSkillsByCodes(List<String> skillCodes) {
        try {
            log.info("getSkillsByCodes from common-service started!");
            GetSkillsByCodesRequest request = GetSkillsByCodesRequest.newBuilder()
                    .addAllCodes(skillCodes).build();
            var response = getSkillServiceBlockingStub().getSkillsByCodes(request);
            if (!response.getSuccess()) {
                log.error("getSkillsByCodes failed, response={}", response.getMessage());
                return Collections.emptyList();
            }
            log.info("getSkillsByCodes from common-service success!");
            return response.getSkillsList();
        } catch (Exception e) {
            log.error("getSkillsByCodes failed", e);
            return Collections.emptyList();
        }
    }

    @Override
    public Shift getShiftById(UUID shiftId) {
        try {
            log.info("getShiftById from common-service started!");
            /*if (shiftByIdMap.containsKey(shiftId)) {
                log.info("Exists shift by id [{}] in shiftByIdMap", shiftId);
                return shiftByIdMap.get(shiftId);
            }*/
            GetShiftByIdRequest request = GetShiftByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()).build())
                    .build();
            var response = getShiftServiceBlockingStub().getShiftById(request);
            if (!response.hasShift()) {
                log.error("getShiftById failed, response={}", response.getMessage());
                return null;
            }
            return response.getShift();
        } catch (Exception e) {
            log.error("getShiftById failed", e);
            return null;
        }
    }

    @Override
    public Shift getShiftByCode(String shiftCode) {
        try {
            log.info("getShiftByCode from common-service started!");
            GetShiftByCodeRequest request = GetShiftByCodeRequest.newBuilder()
                    .setCode(shiftCode).build();
            var response = getShiftServiceBlockingStub().getShiftByCode(request);
            if (!response.hasShift()) {
                log.error("getShiftByCode failed, response={}", response.getMessage());
                return null;
            }
            return response.getShift();
        } catch (Exception e) {
            log.error("getShiftByCode failed", e);
            return null;
        }
    }

    @Override
    public Zone getZoneById(UUID zoneId) {
        try {
            log.info("getZoneById from common-service started!");
            GetZoneByIdRequest request = GetZoneByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(zoneId.toString()).build())
                    .build();
            var response = getZoneServiceBlockingStub().getZoneById(request);
            if (!response.hasZone()) {
                log.error("getZoneById failed, response={}", response.getMessage());
                return null;
            }
            return response.getZone();
        } catch (Exception e) {
            log.error("getZoneById failed", e);
            return null;
        }
    }

    @Override
    public Zone getZoneByCode(String zoneCode) {
        try {
            log.info("getZoneByCode from common-service started!");
            GetZoneByCodeRequest request = GetZoneByCodeRequest.newBuilder()
                    .setCode(zoneCode).build();
            var response = getZoneServiceBlockingStub().getZoneByCode(request);
            if (!response.hasZone()) {
                log.error("getZoneByCode failed, response={}", response.getMessage());
                return null;
            }
            return response.getZone();
        } catch (Exception e) {
            log.error("getZoneByCode failed", e);
            return null;
        }
    }

    @Override
    public Skill getSkillById(UUID skillId) {
        try {
            log.info("getSkillById from common-service started!");
            GetSkillByIdRequest request = GetSkillByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(skillId.toString()).build())
                    .build();
            SkillResponse response = getSkillServiceBlockingStub().getSkillById(request);
            if (!response.hasSkill()) {
                log.error("getSkillById failed, response={}", response.getMessage());
                return null;
            }
            log.info("getSkillById from common-service success!");
            return response.getSkill();
        } catch (Exception e) {
            log.error("getSkillById failed", e);
            return null;
        }
    }

    @Override
    public Skill getSkillByCode(String skillCode) {
        try {
            log.info("getSkillByCode from common-service started!");
            GetSkillByCodeRequest request = GetSkillByCodeRequest.newBuilder().setCode(skillCode).build();
            SkillResponse response = getSkillServiceBlockingStub().getSkillByCode(request);
            if (!response.hasSkill()) {
                log.error("getSkillByCode failed, response={}", response.getMessage());
                return null;
            }
            log.info("getSkillByCode from common-service success!");
            return response.getSkill();
        } catch (Exception e) {
            log.error("getSkillByCode failed", e);
            return null;
        }
    }

    @Override
    public Position getPositionById(UUID positionId, boolean withSkills) {
        try {
            log.info("getPositionById from common-service started!");
            GetPositionByIdRequest request = GetPositionByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(positionId.toString()).build())
                    .setWithSkills(withSkills)
                    .build();
            PositionResponse response = getPositionServiceBlockingStub().getPositionById(request);
            if (!response.hasPosition()) {
                log.error("getPositionById failed, response={}", response.getMessage());
                return null;
            }
            log.info("getPositionById from common-service success!");
            return response.getPosition();
        } catch (Exception e) {
            log.error("getPositionById failed", e);
            return null;
        }
    }

    @Override
    public Position getPositionByCode(String positionCode, boolean withSkills) {
        try {
            log.info("getPositionByCode from common-service started!");
            GetPositionByCodeRequest request = GetPositionByCodeRequest.newBuilder()
                    .setCode(positionCode).setWithSkills(withSkills).build();
            PositionResponse response = getPositionServiceBlockingStub().getPositionByCode(request);
            if (!response.hasPosition()) {
                log.error("getPositionByCode failed, response={}", response.getMessage());
                return null;
            }
            log.info("getPositionByCode from common-service success!");
            return response.getPosition();
        } catch (Exception e) {
            log.error("getPositionByCode failed", e);
            return null;
        }
    }

    @Override
    public boolean existsBranchById(UUID branchId) {
        try {
            log.info("existsBranchById from common-service started!");
            /*if (branchByIdMap.containsKey(branchId)) {
                log.info("Exist branch by id [{}] in branchByIdMap", branchId);
                return true;
            }*/
            GetBranchByIdRequest request = GetBranchByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(branchId.toString()).build())
                    .build();
            var response = getBranchServiceBlockingStub().getBranchById(request);
            if (!response.hasBranch()) {
                log.error("existsBranchById failed, response={}", response.getMessage());
                return false;
            }

            // Branch branch = response.getBranch();
            //branchByIdMap.put(branchId, branch);
            log.info("existsBranchById from common-service success!");
            return true;
        } catch (Exception e) {
            log.error("getBranchById failed", e);
            return false;
        }
    }

    @Override
    public boolean existsShiftById(UUID shiftId) {
        try {
            log.info("existsShiftById from common-service started!");
            /*if (shiftByIdMap.containsKey(shiftId)) {
                log.info("Exists shift by id [{}] in shiftByIdMap", shiftId);
                return true;
            }*/
            GetShiftByIdRequest request = GetShiftByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()).build())
                    .build();
            var response = getShiftServiceBlockingStub().getShiftById(request);
            if (!response.getSuccess()) {
                log.error("existsShiftById failed, response={}", response.getMessage());
                return false;
            }

            //shiftByIdMap.put(shiftId, response.getShift());
            log.info("getShiftById from common-service success!");
            return true;
        } catch (Exception e) {
            log.error("existsShiftById failed", e);
            return false;
        }
    }

    @Override
    public boolean existsZoneById(UUID zoneId) {
        try {
            log.info("existsZoneById from common-service started!");
            /*if (zoneByIdMap.containsKey(zoneId)) {
                log.info("Exists zone by id [{}] in zoneByIdMap", zoneId);
                return true;
            }*/
            GetZoneByIdRequest request = GetZoneByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(zoneId.toString()).build())
                    .build();
            var response = getZoneServiceBlockingStub().getZoneById(request);
            if (!response.getSuccess()) {
                log.error("existsZoneById failed, response={}", response.getMessage());
                return false;
            }

            //zoneByIdMap.put(zoneId, response.getZone());
            log.info("existsZoneById from common-service success!");
            return true;
        } catch (Exception e) {
            log.error("existsZoneById failed", e);
            return false;
        }
    }

    private BranchServiceGrpc.BranchServiceBlockingStub getBranchServiceBlockingStub() {
        return BranchServiceGrpc.newBlockingStub(channel);
    }

    private StaffServiceGrpc.StaffServiceBlockingStub getStaffServiceBlockingStub() {
        return StaffServiceGrpc.newBlockingStub(channel);
    }

    private ShiftServiceGrpc.ShiftServiceBlockingStub getShiftServiceBlockingStub() {
        return ShiftServiceGrpc.newBlockingStub(channel);
    }

    private ZoneServiceGrpc.ZoneServiceBlockingStub getZoneServiceBlockingStub() {
        return ZoneServiceGrpc.newBlockingStub(channel);
    }

    private SkillServiceGrpc.SkillServiceBlockingStub getSkillServiceBlockingStub() {
        return SkillServiceGrpc.newBlockingStub(channel);
    }

    private PositionServiceGrpc.PositionServiceBlockingStub getPositionServiceBlockingStub() {
        return PositionServiceGrpc.newBlockingStub(channel);
    }
}
