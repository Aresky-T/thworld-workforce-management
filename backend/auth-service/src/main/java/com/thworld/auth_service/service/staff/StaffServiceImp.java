package com.thworld.auth_service.service.staff;

import com.thworld.auth_service.config.GrpcConfig;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.grpc.service.v1.staff.ExistsStaffByAccountIdRequest;
import com.thworld.grpc.service.v1.staff.ExistsStaffResponse;
import com.thworld.grpc.service.v1.staff.StaffServiceGrpc;
import com.thworld.grpc.uuid.Uuid;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaffServiceImp implements StaffService {
    private static final long DEFAULT_DEADLINE_MS = 3000L;

    private final GrpcConfig grpcConfig;
    private ManagedChannel managedChannel;

    @PostConstruct
    private void init() {
        GrpcConfig.Server commonService = grpcConfig.getCommonService();
        if (commonService.getHost() != null && commonService.getPort() != null) {
            this.managedChannel = ManagedChannelBuilder
                    .forAddress(commonService.getHost(), commonService.getPort())
                    .usePlaintext()
                    .build();
        }
    }

    @PreDestroy
    public void destroy() {
        if (managedChannel != null && !managedChannel.isShutdown()) {
            managedChannel.shutdown();
        }
    }

    @Override
    public boolean existsStaffByAccountId(UUID accountId) {
        try {
            log.debug("Exists staff by account id: {}", accountId);
            ExistsStaffByAccountIdRequest request = ExistsStaffByAccountIdRequest.newBuilder()
                    .setAccountId(Uuid.UUID.newBuilder().setValue(accountId.toString()).build())
                    .build();
            ExistsStaffResponse response = getStaffServiceBlockingStub().existsStaffByAccountId(request);
            if (!response.getSuccess()) {
                throw AuthException.of(response.getMessage());
            }
            return response.getIsExists();
        } catch (Exception e) {
            log.error("[Staff gRPC] Failed to get staff by account id: {}", e.getMessage());
        }
        return false;
    }

    private StaffServiceGrpc.StaffServiceBlockingStub getStaffServiceBlockingStub() {
        Long configuredDeadline = grpcConfig.getCommonService().getDeadlineMs();
        long deadlineMs = (configuredDeadline != null && configuredDeadline > 0)
                ? configuredDeadline
                : DEFAULT_DEADLINE_MS;
        return StaffServiceGrpc.newBlockingStub(this.managedChannel)
                .withDeadlineAfter(deadlineMs, TimeUnit.MILLISECONDS);
    }
}
