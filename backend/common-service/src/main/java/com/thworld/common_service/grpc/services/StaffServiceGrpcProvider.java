package com.thworld.common_service.grpc.services;

import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.grpc.entity.v1.Staff;
import com.thworld.grpc.service.v1.staff.*;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class StaffServiceGrpcProvider extends StaffServiceGrpc.StaffServiceImplBase {
    private final StaffRepository staffRepository;
    private final BranchRepository branchRepository;

    @Transactional
    @Override
    public void getStaffById(GetStaffByIdRequest request, StreamObserver<StaffResponse> responseObserver) {
        try {
            UUID staffId = UUID.fromString(request.getId().getValue());
            Optional<com.thworld.common_service.entity.Staff> staffOpt = staffRepository.findById(staffId);

            if (staffOpt.isPresent()) {
                com.thworld.common_service.entity.Staff dbStaff = staffOpt.get();
                Staff staffProto = GeneralGrpcResources.convertStaffToProto(
                        dbStaff,
                        request.getWithPosition(),
                        request.getWithContract(),
                        request.getWithSkills()
                );
                
                StaffResponse response = StaffResponse.newBuilder()
                        .setStaff(staffProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                StaffResponse response = StaffResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Staff not found with id: " + staffId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by id: {}", e.getMessage(), e);
            StaffResponse response = StaffResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving staff: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getStaffByCode(GetStaffByCodeRequest request, StreamObserver<StaffResponse> responseObserver) {
        try {
            String code = request.getCode();
            Optional<com.thworld.common_service.entity.Staff> staffOpt = staffRepository.findByCode(code);

            if (staffOpt.isPresent()) {
                com.thworld.common_service.entity.Staff staff = staffOpt.get();
                Staff staffProto = GeneralGrpcResources.convertStaffToProto(
                        staff,
                        request.getWithPosition(),
                        request.getWithContract(),
                        request.getWithSkills()
                );
                
                StaffResponse response = StaffResponse.newBuilder()
                        .setStaff(staffProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                StaffResponse response = StaffResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Staff not found with code: " + code)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by code: {}", e.getMessage(), e);
            StaffResponse response = StaffResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving staff: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getStaffByAccountId(GetStaffByAccountIdRequest request, StreamObserver<StaffResponse> responseObserver) {
        try {
            UUID accountId = UUID.fromString(request.getAccountId().getValue());
            Optional<com.thworld.common_service.entity.Staff> staffOpt = staffRepository.findByAccountId(accountId);
            if (staffOpt.isPresent()) {
                com.thworld.common_service.entity.Staff staff = staffOpt.get();
                Staff staffProto = GeneralGrpcResources.convertStaffToProto(
                        staff,
                        request.getWithPosition(),
                        request.getWithContract(),
                        request.getWithSkills()
                );
                StaffResponse response = StaffResponse.newBuilder()
                        .setStaff(staffProto)
                        .setSuccess(true)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            } else {
                StaffResponse response = StaffResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Staff not found with accountId: " + accountId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by account: {}", e.getMessage(), e);
            StaffResponse response = StaffResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving staff: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getStaffsByBranchId(GetStaffsByBranchIdRequest request, StreamObserver<StaffListResponse> responseObserver) {
        try {
            java.util.UUID branchId = UUID.fromString(request.getBranchId().getValue());
            
            // Check if branch exists
            if (!branchRepository.existsById(branchId)) {
                StaffListResponse response = StaffListResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Branch not found with id: " + branchId)
                        .build();
                responseObserver.onNext(response);
                responseObserver.onCompleted();
                return;
            }

            List<com.thworld.common_service.entity.Staff> staffs = staffRepository.findByBranchId(branchId);
            
            List<Staff> staffProtos = staffs.stream()
                    .map(staff -> GeneralGrpcResources.convertStaffToProto(
                            staff,
                            request.getWithPosition(),
                            request.getWithContract(),
                            request.getWithSkills())
                    )
                    .toList();

            StaffListResponse response = StaffListResponse.newBuilder()
                    .addAllStaffs(staffProtos)
                    .setSuccess(true)
                    .build();
            
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("Error retrieving staffs by branch id: {}", e.getMessage(), e);
            StaffListResponse response = StaffListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Error retrieving staffs: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
