package com.thworld.common_service.service.apiconnection;

import com.thworld.common_service.config.GrpcConfig;
import com.thworld.common_service.exception.CommonException;
import com.thworld.grpc.entity.v1.ApiConnection;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionListResponse;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionServiceGrpc;
import com.thworld.grpc.service.v1.apiconnection.GetAllApiConnectionsByServiceRequest;
import com.thworld.grpc.service.v1.apiconnection.GetAllApiConnectionsRequest;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class ApiConnectionGrpcServiceImp implements ApiConnectionGrpcService {
    private final GrpcConfig grpcConfig;
    private ManagedChannel channel;

    @PostConstruct
    public void init() {
        String host = grpcConfig.getAuthService().getHost();
        Integer port = grpcConfig.getAuthService().getPort();
        if (host != null && port != null) {
            this.channel = ManagedChannelBuilder.forAddress(host, port).usePlaintext().build();
        }
    }

    @PreDestroy
    public void destroy() {
        if (channel != null && !channel.isShutdown()) {
            channel.shutdown();
        }
    }

    @Override
    public List<ApiConnection> getAll() {
        try {
            GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();
            ApiConnectionListResponse response = getApiConnectionServiceBlockingStub().getAllApiConnections(request);
            if (!response.getSuccess()) {
                throw new CommonException(response.getMessage());
            }
            return response.getApiConnectionList();
        } catch (Exception e) {
            log.error("[ApiConnection gRPC] getAll failed: {}", e.getMessage(), e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<ApiConnection> getAllByService(String service) {
        try {
            GetAllApiConnectionsByServiceRequest request = GetAllApiConnectionsByServiceRequest
                    .newBuilder().setService(service).build();
            ApiConnectionListResponse response = getApiConnectionServiceBlockingStub()
                    .getAllApiConnectionsByService(request);
            if (!response.getSuccess()) {
                throw new CommonException(response.getMessage());
            }
            return response.getApiConnectionList();
        } catch (Exception e) {
            log.error("[ApiConnection gRPC] getAllByService failed: {}", e.getMessage(), e);
            return Collections.emptyList();
        }
    }

    private ApiConnectionServiceGrpc.ApiConnectionServiceBlockingStub getApiConnectionServiceBlockingStub() {
        long deadlineMs = Optional.ofNullable(grpcConfig.getAuthService().getDeadlineMs())
                .filter(d -> d > 0)
                .orElse(3000L);
        return ApiConnectionServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(deadlineMs, TimeUnit.MILLISECONDS);
    }
}
