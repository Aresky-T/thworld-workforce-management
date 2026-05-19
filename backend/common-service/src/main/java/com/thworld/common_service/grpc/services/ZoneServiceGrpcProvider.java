package com.thworld.common_service.grpc.services;

import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.ZoneRepository;
import com.thworld.grpc.entity.v1.Zone;
import com.thworld.grpc.service.v1.zone.*;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class ZoneServiceGrpcProvider extends ZoneServiceGrpc.ZoneServiceImplBase {
    private final ZoneRepository zoneRepository;
    private final BranchRepository branchRepository;

    @Override
    public void getZoneById(GetZoneByIdRequest request, StreamObserver<ZoneResponse> responseObserver) {
        try {
            java.util.UUID zoneId = UUID.fromString(request.getId().getValue());
            Optional<com.thworld.common_service.entity.Zone> zoneOpt = zoneRepository.findById(zoneId);

            if (zoneOpt.isPresent()) {
                com.thworld.common_service.entity.Zone zone = zoneOpt.get();
                Zone zoneProto = GeneralGrpcResources.convertZoneToProto(zone, request.getWithParent());
                
                ZoneResponse response = ZoneResponse.newBuilder()
                        .setZone(zoneProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                ZoneResponse response = ZoneResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Zone not found with id: " + zoneId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving zone by id: {}", e.getMessage(), e);
            ZoneResponse response = ZoneResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving zone: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Override
    public void getZoneByCode(GetZoneByCodeRequest request, StreamObserver<ZoneResponse> responseObserver) {
        try {
            String code = request.getCode();
            Optional<com.thworld.common_service.entity.Zone> zoneOpt = zoneRepository.findByCode(code);

            if (zoneOpt.isPresent()) {
                com.thworld.common_service.entity.Zone zone = zoneOpt.get();
                Zone zoneProto = GeneralGrpcResources.convertZoneToProto(zone, request.getWithParent());
                
                ZoneResponse response = ZoneResponse.newBuilder()
                        .setZone(zoneProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                ZoneResponse response = ZoneResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Zone not found with code: " + code)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving zone by code: {}", e.getMessage(), e);
            ZoneResponse response = ZoneResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving zone: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Override
    public void getZonesByBranchId(GetZonesByBranchIdRequest request, StreamObserver<ZoneListResponse> responseObserver) {
        try {
            java.util.UUID branchId = UUID.fromString(request.getBranchId().getValue());
            
            // Check if branch exists
            if (!branchRepository.existsById(branchId)) {
                ZoneListResponse response = ZoneListResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Branch not found with id: " + branchId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
                return;
            }

            List<com.thworld.common_service.entity.Zone> zones = zoneRepository.findByBranchId(branchId);
            
            List<Zone> zoneProtoList = zones.stream()
                    .map(zone -> GeneralGrpcResources.convertZoneToProto(zone, request.getWithParent()))
                    .toList();

            ZoneListResponse response = ZoneListResponse.newBuilder()
                    .addAllZones(zoneProtoList)
                    .setSuccess(true)
                    .build();
            
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("Error retrieving zones by branch id: {}", e.getMessage(), e);
            ZoneListResponse response = ZoneListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving zones: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
