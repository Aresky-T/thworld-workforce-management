package com.thworld.scheduling_service.service.group;

import com.thworld.grpc.entity.v1.Group;
import com.thworld.grpc.service.v1.group.GetGroupByCodeRequest;
import com.thworld.grpc.service.v1.group.GetGroupByIdRequest;
import com.thworld.grpc.service.v1.group.GroupResponse;
import com.thworld.grpc.service.v1.group.GroupServiceGrpc;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.scheduling_service.config.GrpcConfig;
import com.thworld.scheduling_service.exception.SchedulingException;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class GroupGrpcServiceImp implements GroupGrpcService {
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
    public Optional<Group> getGroupById(String id) {
        try {
            GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(id).build()).build();

            GroupResponse response = getGroupBlockingSub().getGroupById(request);
            if (!response.getSuccess()) {
                throw new SchedulingException(response.getMessage());
            }
            return response.hasGroup() ? Optional.of(response.getGroup()) : Optional.empty();
        } catch (Exception e) {
            log.error("[Group gRPC] getGroupById failed: {}", e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public Optional<Group> getGroupByCode(String code) {
        try {
            GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                    .setCode(code).build();
            GroupResponse response = getGroupBlockingSub().getGroupByCode(request);
            if (!response.getSuccess()) {
                throw new SchedulingException(response.getMessage());
            }
            return response.hasGroup() ? Optional.of(response.getGroup()) : Optional.empty();
        } catch (Exception e) {
            log.error("[Group gRPC] getGroupByCode failed: {}", e.getMessage());
            return Optional.empty();
        }
    }

    private GroupServiceGrpc.GroupServiceBlockingStub getGroupBlockingSub() {
        Long configuredDeadlineMs = grpcConfig.getAuthService().getDeadlineMs();
        return GroupServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(
                        configuredDeadlineMs != null && configuredDeadlineMs > 0 ? configuredDeadlineMs : 3000L,
                        TimeUnit.MILLISECONDS
                );
    }
}
