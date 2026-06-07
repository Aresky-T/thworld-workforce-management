package com.thworld.auth_service.grpc.services;

import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.grpc.GeneralGrpcResources;
import com.thworld.auth_service.repository.ApiConnectionRepository;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionListResponse;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionServiceGrpc;
import com.thworld.grpc.service.v1.apiconnection.GetAllApiConnectionsByServiceRequest;
import com.thworld.grpc.service.v1.apiconnection.GetAllApiConnectionsRequest;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class ApiConnectionGrpcProvider extends ApiConnectionServiceGrpc.ApiConnectionServiceImplBase {
    private final ApiConnectionRepository apiConnectionRepository;

    @Transactional
    @Override
    public void getAllApiConnections(GetAllApiConnectionsRequest request, StreamObserver<ApiConnectionListResponse> responseObserver) {
        try {
            log.info("[getAllApiConnections] request: {}", request);
            var apiConnections = apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)
                    .stream().map(GeneralGrpcResources::convertApiConnectionToProto).toList();
            ApiConnectionListResponse response = ApiConnectionListResponse.newBuilder()
                    .addAllApiConnection(apiConnections)
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getAllApiConnections] error: {}", e.getMessage(), e);
            ApiConnectionListResponse response = ApiConnectionListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getAllApiConnections] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getAllApiConnectionsByService(GetAllApiConnectionsByServiceRequest request, StreamObserver<ApiConnectionListResponse> responseObserver) {
        try {
            log.info("[getAllApiConnectionsByService] request: {}", request);
            String service = request.getService();
            var apiConnections = apiConnectionRepository.findAllByServiceAndActiveStatus(service, ActiveStatus.ACTIVE)
                    .stream().map(GeneralGrpcResources::convertApiConnectionToProto).toList();
            ApiConnectionListResponse response = ApiConnectionListResponse.newBuilder()
                    .addAllApiConnection(apiConnections)
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getAllApiConnections] error: {}", e.getMessage(), e);
            ApiConnectionListResponse response = ApiConnectionListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getAllApiConnections] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
