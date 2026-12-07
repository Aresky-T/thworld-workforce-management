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
import com.thworld.scheduling_service.cache.BranchCacheKey;
import com.thworld.scheduling_service.cache.StaffCacheKey;
import com.thworld.scheduling_service.config.GrpcConfig;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommonGrpcServiceImp implements CommonGrpcService {
    private static final String CIRCUIT_BREAKER_NAME = "commonGrpc";
    private static final long DEFAULT_GRPC_DEADLINE_MS = 3000L;

    private static final String CACHE_STAFF_BY_ID = "staffById";
    private static final String CACHE_STAFF_BY_ACCOUNT_ID = "staffByAccountId";
    private static final String CACHE_STAFFS_BY_BRANCH_ID = "staffsByBranchId";
    private static final String CACHE_BRANCH_BY_ID = "branchById";
    private static final String CACHE_BRANCH_BY_CODE = "branchByCode";

    private final GrpcConfig grpcConfig;
    private final CacheManager caffeineCacheManager;
    private ManagedChannel channel;

    @PostConstruct
    public void init() {
        String host = grpcConfig.getCommonService().getHost();
        Integer port = grpcConfig.getCommonService().getPort();
        if (host != null && port != null) {
            this.channel = ManagedChannelBuilder.forAddress(host, port).usePlaintext().build();
            log.info("Common-Service grpc channel initialized (deadline={}ms).", resolveDeadlineMs());
        }
    }

    @PreDestroy
    public void destroy() {
        if (channel != null && !channel.isShutdown()) {
            channel.shutdown();
            log.info("Common-Service channel shutdown.");
        }
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_BRANCH_BY_ID,
            key = "new com.thworld.scheduling_service.cache.BranchCacheKey(#id, null, #withStaffs, #withShifts, #withZones)",
            unless = "#result == null"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getBranchByIdFallback")
    public Branch getBranchById(UUID id, boolean withStaffs, boolean withShifts, boolean withZones) {
        log.info("getBranchById from common-service started!");
        GetBranchByIdRequest request = GetBranchByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(id.toString()).build())
                .setWithStaffs(withStaffs)
                .setWithShifts(withShifts)
                .setWithZones(withZones)
                .setWithLocation(false)
                .build();
        var response = getBranchServiceBlockingStub().getBranchById(request);
        if (!response.hasBranch()) {
            log.error("getBranchById failed, response={}", response.getMessage());
            return null;
        }

        log.info("getBranchById from common-service success!");
        return response.getBranch();
    }

    @SuppressWarnings("unused")
    private Branch getBranchByIdFallback(UUID id, boolean withStaffs, boolean withShifts, boolean withZones, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getBranchById fallback for id={}: {}", id, t.getMessage());
        return null;
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_BRANCH_BY_CODE,
            key = "new com.thworld.scheduling_service.cache.BranchCacheKey(null, #branchCode, false, false, false)",
            unless = "#result == null"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getBranchByCodeSimpleFallback")
    public Branch getBranchByCode(String branchCode) {
        return fetchBranchByCode(branchCode, false, false, false);
    }

    @SuppressWarnings("unused")
    private Branch getBranchByCodeSimpleFallback(String branchCode, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getBranchByCode fallback for code={}: {}", branchCode, t.getMessage());
        return null;
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_BRANCH_BY_CODE,
            key = "new com.thworld.scheduling_service.cache.BranchCacheKey(null, #branchCode, #withStaffs, #withShifts, #withZones)",
            unless = "#result == null"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getBranchByCodeFallback")
    public Branch getBranchByCode(String branchCode, boolean withStaffs, boolean withShifts, boolean withZones) {
        return fetchBranchByCode(branchCode, withStaffs, withShifts, withZones);
    }

    @SuppressWarnings("unused")
    private Branch getBranchByCodeFallback(String branchCode, boolean withStaffs, boolean withShifts, boolean withZones, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getBranchByCode fallback for code={}: {}", branchCode, t.getMessage());
        return null;
    }

    private Branch fetchBranchByCode(String branchCode, boolean withStaffs, boolean withShifts, boolean withZones) {
        log.info("getBranchByCode from common-service started!");
        GetBranchByCodeRequest request = GetBranchByCodeRequest.newBuilder()
                .setCode(branchCode)
                .setWithStaffs(withStaffs)
                .setWithShifts(withShifts)
                .setWithZones(withZones)
                .setWithLocation(false)
                .build();
        var response = getBranchServiceBlockingStub().getBranchByCode(request);
        if (!response.hasBranch()) {
            log.error("getBranchByCode failed, response={}", response.getMessage());
            return null;
        }

        log.info("getBranchByCode from common-service success!");
        return response.getBranch();
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_STAFF_BY_ID,
            key = "new com.thworld.scheduling_service.cache.StaffCacheKey(#staffId, null, null, #withPosition, #withContract, #withSkills)",
            unless = "#result == null"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffByIdFallback")
    public Staff getStaffById(UUID staffId, boolean withPosition, boolean withContract, boolean withSkills) {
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
    }

    @SuppressWarnings("unused")
    private Staff getStaffByIdFallback(UUID staffId, boolean withPosition, boolean withContract, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffById fallback for staffId={}: {}", staffId, t.getMessage());
        return null;
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_STAFF_BY_ACCOUNT_ID,
            key = "new com.thworld.scheduling_service.cache.StaffCacheKey(null, #accountId, null, #withPosition, #withContract, #withSkills)",
            unless = "#result == null"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffByAccountIdFallback")
    public Staff getStaffByAccountId(UUID accountId, boolean withPosition, boolean withContract, boolean withSkills) {
        log.info("getStaffByUserId from common-service started!");
        GetStaffByAccountIdRequest request = GetStaffByAccountIdRequest.newBuilder()
                .setAccountId(Uuid.UUID.newBuilder().setValue(accountId.toString()).build())
                .setWithPosition(withPosition)
                .setWithContract(withContract)
                .setWithSkills(withSkills)
                .build();
        var response = getStaffServiceBlockingStub().getStaffByAccountId(request);
        if (!response.getSuccess()) {
            log.error("getStaffByAccountId failed, response={}", response.getMessage());
            return null;
        }
        log.info("getStaffByUserId from common-service success!");
        return response.getStaff();
    }

    @SuppressWarnings("unused")
    private Staff getStaffByAccountIdFallback(UUID accountId, boolean withPosition, boolean withContract, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffByAccountId fallback for accountId={}: {}", accountId, t.getMessage());
        return null;
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_STAFFS_BY_BRANCH_ID,
            key = "new com.thworld.scheduling_service.cache.StaffCacheKey(null, null, #branchId, #withPosition, #withContract, #withSkills)",
            unless = "#result == null || #result.isEmpty()"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffsByBranchIdFallback")
    public List<Staff> getStaffsByBranchId(UUID branchId, boolean withPosition, boolean withContract, boolean withSkills) {
        return fetchStaffsByBranchId(branchId, withPosition, withContract, withSkills);
    }

    @SuppressWarnings("unused")
    private List<Staff> getStaffsByBranchIdFallback(UUID branchId, boolean withPosition, boolean withContract, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffsByBranchId fallback for branchId={}: {}", branchId, t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_STAFFS_BY_BRANCH_ID,
            key = "new com.thworld.scheduling_service.cache.StaffCacheKey(null, null, #branchId, false, false, false)",
            unless = "#result == null || #result.isEmpty()"
    )
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffsByBranchIdSimpleFallback")
    public List<Staff> getStaffsByBranchId(UUID branchId) {
        return fetchStaffsByBranchId(branchId, false, false, false);
    }

    @SuppressWarnings("unused")
    private List<Staff> getStaffsByBranchIdSimpleFallback(UUID branchId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffsByBranchId fallback for branchId={}: {}", branchId, t.getMessage());
        return Collections.emptyList();
    }

    private List<Staff> fetchStaffsByBranchId(UUID branchId, boolean withPosition, boolean withContract, boolean withSkills) {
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
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffsByIdsFallback")
    public List<Staff> getStaffsByIds(Set<UUID> ids, boolean withPosition, boolean withContract, boolean withSkills) {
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
    }

    @SuppressWarnings("unused")
    private List<Staff> getStaffsByIdsFallback(Set<UUID> ids, boolean withPosition, boolean withContract, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffsByIds fallback: {}", t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getStaffsByCodesFallback")
    public List<Staff> getStaffsByCodes(List<String> codes, boolean withPosition, boolean withContract, boolean withSkills) {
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
    }

    @SuppressWarnings("unused")
    private List<Staff> getStaffsByCodesFallback(List<String> codes, boolean withPosition, boolean withContract, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getStaffsByCodes fallback: {}", t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getShiftsByBranchIdFallback")
    public List<Shift> getShiftsByBranchId(UUID branchId) {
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
    }

    @SuppressWarnings("unused")
    private List<Shift> getShiftsByBranchIdFallback(UUID branchId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getShiftsByBranchId fallback for branchId={}: {}", branchId, t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getZonesByBranchIdFallback")
    public List<Zone> getZonesByBranchId(UUID branchId) {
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
    }

    @SuppressWarnings("unused")
    private List<Zone> getZonesByBranchIdFallback(UUID branchId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getZonesByBranchId fallback for branchId={}: {}", branchId, t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getSkillsByIdsFallback")
    public List<Skill> getSkillsByIds(List<String> skillIds) {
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
    }

    @SuppressWarnings("unused")
    private List<Skill> getSkillsByIdsFallback(List<String> skillIds, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getSkillsByIds fallback: {}", t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getSkillsByCodesFallback")
    public List<Skill> getSkillsByCodes(List<String> skillCodes) {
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
    }

    @SuppressWarnings("unused")
    private List<Skill> getSkillsByCodesFallback(List<String> skillCodes, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getSkillsByCodes fallback: {}", t.getMessage());
        return Collections.emptyList();
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getShiftByIdFallback")
    public Shift getShiftById(UUID shiftId) {
        log.info("getShiftById from common-service started!");
        GetShiftByIdRequest request = GetShiftByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()).build())
                .build();
        var response = getShiftServiceBlockingStub().getShiftById(request);
        if (!response.hasShift()) {
            log.error("getShiftById failed, response={}", response.getMessage());
            return null;
        }
        return response.getShift();
    }

    @SuppressWarnings("unused")
    private Shift getShiftByIdFallback(UUID shiftId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getShiftById fallback for shiftId={}: {}", shiftId, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getShiftByCodeFallback")
    public Shift getShiftByCode(String shiftCode) {
        log.info("getShiftByCode from common-service started!");
        GetShiftByCodeRequest request = GetShiftByCodeRequest.newBuilder()
                .setCode(shiftCode).build();
        var response = getShiftServiceBlockingStub().getShiftByCode(request);
        if (!response.hasShift()) {
            log.error("getShiftByCode failed, response={}", response.getMessage());
            return null;
        }
        return response.getShift();
    }

    @SuppressWarnings("unused")
    private Shift getShiftByCodeFallback(String shiftCode, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getShiftByCode fallback for shiftCode={}: {}", shiftCode, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getZoneByIdFallback")
    public Zone getZoneById(UUID zoneId) {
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
    }

    @SuppressWarnings("unused")
    private Zone getZoneByIdFallback(UUID zoneId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getZoneById fallback for zoneId={}: {}", zoneId, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getZoneByCodeFallback")
    public Zone getZoneByCode(String zoneCode) {
        log.info("getZoneByCode from common-service started!");
        GetZoneByCodeRequest request = GetZoneByCodeRequest.newBuilder()
                .setCode(zoneCode).build();
        var response = getZoneServiceBlockingStub().getZoneByCode(request);
        if (!response.hasZone()) {
            log.error("getZoneByCode failed, response={}", response.getMessage());
            return null;
        }
        return response.getZone();
    }

    @SuppressWarnings("unused")
    private Zone getZoneByCodeFallback(String zoneCode, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getZoneByCode fallback for zoneCode={}: {}", zoneCode, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getSkillByIdFallback")
    public Skill getSkillById(UUID skillId) {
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
    }

    @SuppressWarnings("unused")
    private Skill getSkillByIdFallback(UUID skillId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getSkillById fallback for skillId={}: {}", skillId, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getSkillByCodeFallback")
    public Skill getSkillByCode(String skillCode) {
        log.info("getSkillByCode from common-service started!");
        GetSkillByCodeRequest request = GetSkillByCodeRequest.newBuilder().setCode(skillCode).build();
        SkillResponse response = getSkillServiceBlockingStub().getSkillByCode(request);
        if (!response.hasSkill()) {
            log.error("getSkillByCode failed, response={}", response.getMessage());
            return null;
        }
        log.info("getSkillByCode from common-service success!");
        return response.getSkill();
    }

    @SuppressWarnings("unused")
    private Skill getSkillByCodeFallback(String skillCode, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getSkillByCode fallback for skillCode={}: {}", skillCode, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getPositionByIdFallback")
    public Position getPositionById(UUID positionId, boolean withSkills) {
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
    }

    @SuppressWarnings("unused")
    private Position getPositionByIdFallback(UUID positionId, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getPositionById fallback for positionId={}: {}", positionId, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "getPositionByCodeFallback")
    public Position getPositionByCode(String positionCode, boolean withSkills) {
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
    }

    @SuppressWarnings("unused")
    private Position getPositionByCodeFallback(String positionCode, boolean withSkills, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] getPositionByCode fallback for positionCode={}: {}", positionCode, t.getMessage());
        return null;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "existsBranchByIdFallback")
    public boolean existsBranchById(UUID branchId) {
        log.info("existsBranchById from common-service started!");
        GetBranchByIdRequest request = GetBranchByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(branchId.toString()).build())
                .build();
        var response = getBranchServiceBlockingStub().getBranchById(request);
        if (!response.hasBranch()) {
            log.error("existsBranchById failed, response={}", response.getMessage());
            return false;
        }
        log.info("existsBranchById from common-service success!");
        return true;
    }

    @SuppressWarnings("unused")
    private boolean existsBranchByIdFallback(UUID branchId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] existsBranchById fallback for branchId={}: {}", branchId, t.getMessage());
        return false;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "existsShiftByIdFallback")
    public boolean existsShiftById(UUID shiftId) {
        log.info("existsShiftById from common-service started!");
        GetShiftByIdRequest request = GetShiftByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(shiftId.toString()).build())
                .build();
        var response = getShiftServiceBlockingStub().getShiftById(request);
        if (!response.getSuccess()) {
            log.error("existsShiftById failed, response={}", response.getMessage());
            return false;
        }
        log.info("getShiftById from common-service success!");
        return true;
    }

    @SuppressWarnings("unused")
    private boolean existsShiftByIdFallback(UUID shiftId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] existsShiftById fallback for shiftId={}: {}", shiftId, t.getMessage());
        return false;
    }

    @Override
    @CircuitBreaker(name = CIRCUIT_BREAKER_NAME, fallbackMethod = "existsZoneByIdFallback")
    public boolean existsZoneById(UUID zoneId) {
        log.info("existsZoneById from common-service started!");
        GetZoneByIdRequest request = GetZoneByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(zoneId.toString()).build())
                .build();
        var response = getZoneServiceBlockingStub().getZoneById(request);
        if (!response.getSuccess()) {
            log.error("existsZoneById failed, response={}", response.getMessage());
            return false;
        }
        log.info("existsZoneById from common-service success!");
        return true;
    }

    @SuppressWarnings("unused")
    private boolean existsZoneByIdFallback(UUID zoneId, Throwable t) {
        log.error("[CircuitBreaker:commonGrpc] existsZoneById fallback for zoneId={}: {}", zoneId, t.getMessage());
        return false;
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictStaffById(UUID staffId) {
        Cache cache = caffeineCacheManager.getCache(CACHE_STAFF_BY_ID);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<StaffCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.staffId() != null)
                    .filter(key -> key.staffId().equals(staffId))
                    .forEach(cache::evict);
            log.debug("Evicted cache: staffById, key={}", staffId);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictStaffByAccountId(UUID accountId) {
        Cache cache = caffeineCacheManager.getCache(CACHE_STAFF_BY_ACCOUNT_ID);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<StaffCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.accountId() != null)
                    .filter(key -> key.accountId().equals(accountId))
                    .forEach(cache::evict);
            log.debug("Evicted cache: staffByAccountId, key={}", accountId);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictStaffsByBranchId(UUID branchId) {
        Cache cache = caffeineCacheManager.getCache(CACHE_STAFFS_BY_BRANCH_ID);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<StaffCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.branchId() != null)
                    .filter(key -> key.branchId().equals(branchId))
                    .forEach(cache::evict);
            log.debug("Evicted cache: staffsByBranchId, key={}", branchId);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictBranchById(UUID branchId) {
        Cache cache = caffeineCacheManager.getCache(CACHE_BRANCH_BY_ID);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<BranchCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.branchId() != null)
                    .filter(key -> key.branchId().equals(branchId))
                    .forEach(cache::evict);
            log.debug("Evicted cache: branchById, key={}", branchId);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictBranchByCode(String branchCode) {
        Cache cache = caffeineCacheManager.getCache(CACHE_BRANCH_BY_CODE);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<BranchCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.branchCode() != null)
                    .filter(key -> key.branchCode().equals(branchCode))
                    .forEach(cache::evict);
            log.debug("Evicted cache: branchByCode, key={}", branchCode);
        }
    }

    @Override
    public void evictAllStaffCaches() {
        clearCacheByName(CACHE_STAFF_BY_ID);
        clearCacheByName(CACHE_STAFF_BY_ACCOUNT_ID);
        clearCacheByName(CACHE_STAFFS_BY_BRANCH_ID);
        log.info("Evicted ALL staff caches");
    }

    @Override
    public void evictAllBranchCaches() {
        clearCacheByName(CACHE_BRANCH_BY_ID);
        clearCacheByName(CACHE_BRANCH_BY_CODE);
        log.info("Evicted ALL branch caches");
    }

    private void clearCacheByName(String cacheName) {
        Cache cache = caffeineCacheManager.getCache(cacheName);
        if (cache != null) cache.clear();
    }

    private void clearCacheByName(String cacheName, Object key) {
        Cache cache = caffeineCacheManager.getCache(cacheName);
        if (cache != null) {
            cache.evict(key);
            log.debug("Evicted key {} for cache {}", key.toString(), cacheName);
        }
    }

    private long resolveDeadlineMs() {
        Long configured = grpcConfig.getCommonService().getDeadlineMs();
        return configured != null && configured > 0 ? configured : DEFAULT_GRPC_DEADLINE_MS;
    }

    private BranchServiceGrpc.BranchServiceBlockingStub getBranchServiceBlockingStub() {
        return BranchServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }

    private StaffServiceGrpc.StaffServiceBlockingStub getStaffServiceBlockingStub() {
        return StaffServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }

    private ShiftServiceGrpc.ShiftServiceBlockingStub getShiftServiceBlockingStub() {
        return ShiftServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }

    private ZoneServiceGrpc.ZoneServiceBlockingStub getZoneServiceBlockingStub() {
        return ZoneServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }

    private SkillServiceGrpc.SkillServiceBlockingStub getSkillServiceBlockingStub() {
        return SkillServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }

    private PositionServiceGrpc.PositionServiceBlockingStub getPositionServiceBlockingStub() {
        return PositionServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(resolveDeadlineMs(), TimeUnit.MILLISECONDS);
    }
}
