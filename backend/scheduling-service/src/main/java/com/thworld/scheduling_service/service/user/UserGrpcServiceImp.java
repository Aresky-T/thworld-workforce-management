package com.thworld.scheduling_service.service.user;

import com.thworld.grpc.entity.v1.User;
import com.thworld.grpc.service.v1.user.*;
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
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserGrpcServiceImp implements UserGrpcService {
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
    public Optional<User> getUserById(UUID id) {
        return getUserById(id, false);
    }

    @Override
    public Optional<User> getUserById(UUID id, boolean withRoleGroups) {
        try {
            GetUserByIdRequest request = GetUserByIdRequest.newBuilder()
                    .setId(Uuid.UUID.newBuilder().setValue(id.toString()).build())
                    .setWithRoleGroups(withRoleGroups)
                    .build();
            UserResponse response = getUserServiceStub().getUserById(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new SchedulingException("[User gRPC] getUserById failed: " + e.getMessage());
        }
    }

    @Override
    public Optional<User> getUserByUsername(String username) {
        return getUserByUsername(username, false);
    }

    @Override
    public Optional<User> getUserByUsername(String username, boolean withRoleGroups) {
        try {
            GetUserByUsernameRequest request = GetUserByUsernameRequest.newBuilder()
                    .setUsername(username).setWithRoleGroups(withRoleGroups).build();
            UserResponse response = getUserServiceStub().getUserByUsername(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new SchedulingException("[User gRPC] getUserByUsername failed: " + e.getMessage());
        }
    }

    @Override
    public Optional<User> getUserByEmail(String email) {
        return getUserByEmail(email, false);
    }

    @Override
    public Optional<User> getUserByEmail(String email, boolean withRoleGroups) {
        try {
            GetUserByEmailRequest request = GetUserByEmailRequest.newBuilder()
                    .setEmail(email).setWithRoleGroups(withRoleGroups).build();
            UserResponse response = getUserServiceStub().getUserByEmail(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new SchedulingException("[User gRPC] getUserByEmail failed: " + e.getMessage());
        }
    }

    @Override
    public boolean existsById(UUID id) {
        throw new UnsupportedOperationException("Not supported yet.");
    }

    @Override
    public boolean existsByUsername(String username) {
        throw new UnsupportedOperationException("Not supported yet.");
    }

    @Override
    public boolean existsByEmail(String email) {
        throw new UnsupportedOperationException("Not supported yet.");
    }

    private UserServiceGrpc.UserServiceBlockingStub getUserServiceStub() {
        return UserServiceGrpc.newBlockingStub(channel);
    }
}
