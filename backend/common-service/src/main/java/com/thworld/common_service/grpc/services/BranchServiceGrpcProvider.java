package com.thworld.common_service.grpc.services;

import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.grpc.entity.v1.*;
import com.thworld.grpc.service.v1.branch.BranchResponse;
import com.thworld.grpc.service.v1.branch.BranchServiceGrpc;
import com.thworld.grpc.service.v1.branch.GetBranchByCodeRequest;
import com.thworld.grpc.service.v1.branch.GetBranchByIdRequest;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class BranchServiceGrpcProvider extends BranchServiceGrpc.BranchServiceImplBase {
    private final BranchRepository branchRepository;

    @Transactional
    @Override
    public void getBranchById(GetBranchByIdRequest request, StreamObserver<BranchResponse> responseObserver) {
        try {
            java.util.UUID branchId = UUID.fromString(request.getId().getValue());
            Optional<com.thworld.common_service.entity.Branch> dbBranchOpt = branchRepository.findById(branchId);
            if (dbBranchOpt.isPresent()) {
                Branch branchProto = GeneralGrpcResources.convertBranchToProto(
                        dbBranchOpt.get(),
                        request.getWithStaffs(),
                        request.getWithShifts(),
                        request.getWithZones(),
                        request.getWithLocation()
                );
                
                BranchResponse response = BranchResponse.newBuilder()
                        .setBranch(branchProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                BranchResponse response = BranchResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Branch not found with id: " + branchId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving branch by id: {}", e.getMessage(), e);
            BranchResponse response = BranchResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving branch: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getBranchByCode(GetBranchByCodeRequest request, StreamObserver<BranchResponse> responseObserver) {
        try {
            String code = request.getCode();
            Optional<com.thworld.common_service.entity.Branch> dbBranchOpt = branchRepository.findByCode(code);

            if (dbBranchOpt.isPresent()) {
                Branch branchProto = GeneralGrpcResources.convertBranchToProto(
                        dbBranchOpt.get(),
                        request.getWithStaffs(),
                        request.getWithShifts(),
                        request.getWithZones(),
                        request.getWithLocation()
                );

                BranchResponse response = BranchResponse.newBuilder()
                        .setBranch(branchProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                BranchResponse response = BranchResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Branch not found with code: " + code)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving branch by code: {}", e.getMessage(), e);
            BranchResponse response = BranchResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving branch: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
