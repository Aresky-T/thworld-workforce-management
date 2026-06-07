package com.thworld.common_service.grpc.services;

import com.thworld.common_service.enumerate.ActiveStatus;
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
                sendStaffResponse(
                        responseObserver, staffOpt,
                        request.getWithPosition(), request.getWithContract(), request.getWithSkills()
                );
            } else {
                sendErrorStaffResponse(responseObserver, "Staff not found with id: " + staffId);
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by id: {}", e.getMessage(), e);
            sendErrorStaffResponse(responseObserver, "Error retrieving staff: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public void getStaffByCode(GetStaffByCodeRequest request, StreamObserver<StaffResponse> responseObserver) {
        try {
            String code = request.getCode();
            Optional<com.thworld.common_service.entity.Staff> staffOpt = staffRepository.findByCode(code);

            if (staffOpt.isPresent()) {
                sendStaffResponse(
                        responseObserver, staffOpt,
                        request.getWithPosition(), request.getWithContract(), request.getWithSkills()
                );
            } else {
                sendErrorStaffResponse(responseObserver, "Staff not found with code: " + code);
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by code: {}", e.getMessage(), e);
            sendErrorStaffResponse(responseObserver, "Error retrieving staff: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public void getStaffByAccountId(GetStaffByAccountIdRequest request, StreamObserver<StaffResponse> responseObserver) {
        try {
            UUID accountId = UUID.fromString(request.getAccountId().getValue());
            Optional<com.thworld.common_service.entity.Staff> staffOpt = staffRepository.findByAccountId(accountId);
            if (staffOpt.isPresent()) {
                sendStaffResponse(
                        responseObserver, staffOpt,
                        request.getWithPosition(), request.getWithContract(), request.getWithSkills()
                );
            } else {
                sendErrorStaffResponse(responseObserver, "Staff not found with accountId: " + accountId);
            }
        } catch (Exception e) {
            log.error("Error retrieving staff by account: {}", e.getMessage(), e);
            sendErrorStaffResponse(responseObserver, "Error retrieving staff: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public void getStaffsByBranchId(GetStaffsByBranchIdRequest request, StreamObserver<StaffListResponse> responseObserver) {
        try {
            java.util.UUID branchId = UUID.fromString(request.getBranchId().getValue());

            // Check if branch exists
            if (!branchRepository.existsById(branchId)) {
                sendErrorStaffListResponse(responseObserver, "Branch not found with id: " + branchId);
                return;
            }

            List<com.thworld.common_service.entity.Staff> staffs = staffRepository.findByBranchId(branchId);

            sendStaffListResponse(
                    responseObserver, staffs,
                    request.getWithPosition(),
                    request.getWithContract(),
                    request.getWithSkills()
            );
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

    @Transactional
    @Override
    public void getStaffsByIdList(GetStaffsByIdListRequest request, StreamObserver<StaffListResponse> responseObserver) {
        try {
            List<java.util.UUID> staffIds = request.getIdsList().stream()
                    .map(id -> UUID.fromString(id.getValue())).toList();

            List<com.thworld.common_service.entity.Staff> staffs = staffRepository
                    .findAllByIdInAndStatus(staffIds, ActiveStatus.ACTIVE);

            sendStaffListResponse(
                    responseObserver, staffs,
                    request.getWithPosition(),
                    request.getWithContract(),
                    request.getWithSkills()
            );
        } catch (Exception e) {
            log.error("Error retrieving staffs by staff ids: {}", e.getMessage(), e);
            sendErrorStaffListResponse(responseObserver, "Error retrieving staffs by ids: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public void getStaffsByCodeList(GetStaffsByCodeListRequest request, StreamObserver<StaffListResponse> responseObserver) {
        try {
            List<com.thworld.common_service.entity.Staff> staffs = staffRepository
                    .findAllByCodeInAndStatus(request.getCodesList(), ActiveStatus.ACTIVE);

            sendStaffListResponse(
                    responseObserver, staffs,
                    request.getWithPosition(),
                    request.getWithContract(),
                    request.getWithSkills()
            );
        } catch (Exception e) {
            log.error("Error retrieving staffs by staff codes: {}", e.getMessage(), e);
            sendErrorStaffListResponse(responseObserver, "Error retrieving staffs by staff codes: " + e.getMessage());
        }
    }

    private void sendStaffResponse(
            StreamObserver<StaffResponse> responseObserver,
            Optional<com.thworld.common_service.entity.Staff> staffOpt,
            boolean withPosition, boolean withContract, boolean withSkills
    ) {
        Staff staffProto = staffOpt.map(staff -> GeneralGrpcResources.convertStaffToProto(
                staff,
                withPosition,
                withContract,
                withSkills
        )).orElse(null);

        StaffResponse response = StaffResponse.newBuilder()
                .setStaff(staffProto)
                .setSuccess(true)
                .build();

        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private void sendErrorStaffResponse(StreamObserver<StaffResponse> responseObserver, String errorMessage) {
        StaffResponse response = StaffResponse.newBuilder()
                .setSuccess(false)
                .setMessage(errorMessage)
                .build();
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private void sendStaffListResponse(
            StreamObserver<StaffListResponse> responseObserver,
            List<com.thworld.common_service.entity.Staff> staffs,
            boolean withPosition, boolean withContract, boolean withSkills
    ) {
        List<Staff> staffProtos = staffs.stream()
                .map(staff -> GeneralGrpcResources.convertStaffToProto(
                        staff, withPosition, withContract, withSkills)).toList();

        StaffListResponse response = StaffListResponse.newBuilder()
                .addAllStaffs(staffProtos)
                .setSuccess(true)
                .build();

        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private void sendErrorStaffListResponse(StreamObserver<StaffListResponse> responseObserver, String errorMessage) {
        StaffListResponse response = StaffListResponse.newBuilder()
                .setSuccess(false)
                .setMessage(errorMessage)
                .build();
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }
}
