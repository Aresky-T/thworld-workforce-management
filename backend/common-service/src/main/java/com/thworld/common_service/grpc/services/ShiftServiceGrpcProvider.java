package com.thworld.common_service.grpc.services;

import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.ShiftRepository;
import com.thworld.grpc.entity.v1.Shift;
import com.thworld.grpc.service.v1.shift.*;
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
public class ShiftServiceGrpcProvider extends ShiftServiceGrpc.ShiftServiceImplBase {
    private final BranchRepository branchRepository;
    private final ShiftRepository shiftRepository;

    @Override
    public void getShiftById(GetShiftByIdRequest request, StreamObserver<ShiftResponse> responseObserver) {
        ShiftResponse response;
        try {
            java.util.UUID shiftId = UUID.fromString(request.getId().getValue());
            Optional<com.thworld.common_service.entity.Shift> shiftOpt = shiftRepository.findById(shiftId);
            if (shiftOpt.isPresent()) {
                com.thworld.common_service.entity.Shift shift = shiftOpt.get();
                response = ShiftResponse.newBuilder()
                        .setShift(GeneralGrpcResources.convertShiftToProto(shift))
                        .setSuccess(true)
                        .build();
            } else {
                response = ShiftResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Shift not found with id: " + shiftId.toString())
                        .build();
            }
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("Error retrieving shift by id: {}", e.getMessage(), e);
            response = ShiftResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving shift by id: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Override
    public void getShiftByCode(GetShiftByCodeRequest request, StreamObserver<ShiftResponse> responseObserver) {
        ShiftResponse response;
        try {
            String code = request.getCode();
            Optional<com.thworld.common_service.entity.Shift> shiftOpt = shiftRepository.findByCode(code);
            if (shiftOpt.isPresent()) {
                com.thworld.common_service.entity.Shift shift = shiftOpt.get();
                response = ShiftResponse.newBuilder()
                        .setShift(GeneralGrpcResources.convertShiftToProto(shift))
                        .setSuccess(true)
                        .build();
            } else {
                response = ShiftResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Shift not found with code: " + code)
                        .build();
            }
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("Error retrieving shift by code: {}", e.getMessage(), e);
            response = ShiftResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving shift by code: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Override
    public void getShiftsByBranchId(GetShiftsByBranchIdRequest request, StreamObserver<ShiftListResponse> responseObserver) {
        try {
            java.util.UUID branchId = UUID.fromString(request.getBranchId().getValue());

            // Check if branch exists
            if (!branchRepository.existsById(branchId)) {
                ShiftListResponse response = ShiftListResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Branch not found with id: " + branchId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
                return;
            }

            List<com.thworld.common_service.entity.Shift> shifts = shiftRepository.findByBranchId(branchId);

            List<Shift> shiftProtoList = shifts.stream()
                    .map(GeneralGrpcResources::convertShiftToProto)
                    .toList();

            ShiftListResponse response = ShiftListResponse.newBuilder()
                    .addAllShift(shiftProtoList)
                    .setSuccess(true)
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("Error retrieving shifts by branch id: {}", e.getMessage(), e);
            ShiftListResponse response = ShiftListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving shifts: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
