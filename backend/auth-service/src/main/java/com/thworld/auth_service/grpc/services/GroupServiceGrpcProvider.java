package com.thworld.auth_service.grpc.services;

import com.thworld.auth_service.grpc.GeneralGrpcResources;
import com.thworld.auth_service.repository.GroupRepository;
import com.thworld.grpc.service.v1.group.GetGroupByCodeRequest;
import com.thworld.grpc.service.v1.group.GetGroupByIdRequest;
import com.thworld.grpc.service.v1.group.GroupResponse;
import com.thworld.grpc.service.v1.group.GroupServiceGrpc;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class GroupServiceGrpcProvider extends GroupServiceGrpc.GroupServiceImplBase {
    private final GroupRepository groupRepository;

    @Transactional
    @Override
    public void getGroupById(GetGroupByIdRequest request, StreamObserver<GroupResponse> responseObserver) {
        try {
            log.info("[getGroupById] request: {}", request);
            var group = groupRepository.findById(UUID.fromString(request.getId().getValue()))
                    .orElseThrow(() -> new RuntimeException("Invalid group id: [" + request.getId().getValue() + "]"));

            var groupResponse = GroupResponse.newBuilder()
                    .setGroup(GeneralGrpcResources.convertGroupToProto(group))
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(groupResponse);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getGroupById] error: {}", e.getMessage(), e);
            GroupResponse response = GroupResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getGroupById] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getGroupByCode(GetGroupByCodeRequest request, StreamObserver<GroupResponse> responseObserver) {
        try {
            log.info("[getGroupByCode] request: {}", request);
            var group = groupRepository.findByCode(request.getCode())
                    .orElseThrow(() -> new RuntimeException("Invalid group code [" + request.getCode() + "]"));
            var groupResponse = GroupResponse.newBuilder()
                    .setGroup(GeneralGrpcResources.convertGroupToProto(group))
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(groupResponse);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getGroupByCode] error: {}", e.getMessage(), e);
            GroupResponse response = GroupResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getGroupByCode] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
