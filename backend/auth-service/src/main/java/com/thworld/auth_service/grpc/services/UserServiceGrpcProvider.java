package com.thworld.auth_service.grpc.services;

import com.thworld.auth_service.dto.user.UserCreateForm;
import com.thworld.auth_service.grpc.GeneralGrpcResources;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.grpc.service.v1.user.*;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class UserServiceGrpcProvider extends UserServiceGrpc.UserServiceImplBase {

    private final UserService userService;

    @Transactional
    @Override
    public void createUser(CreateUserRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[createUser] request: {}", request);

            UserCreateForm userCreateForm = UserCreateForm.builder()
                    .username(request.getUsername())
                    .password(request.getPassword())
                    .email(request.getEmail())
                    .fullName(request.getFullName())
                    .build();

            var user = userService.create(userCreateForm);
            UserResponse response = UserResponse.newBuilder()
                    .setUser(GeneralGrpcResources.convertUserToProto(user))
                    .setSuccess(true)
                    .setMessage("User created successfully")
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[createUser] error", e);
            UserResponse response = UserResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Failed to createAndReturnDTO user: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getUserById(GetUserByIdRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserById] request: {}", request);
            var userResponse = userService.getUserById(UUID.fromString(request.getId().getValue()));
            UserResponse response = UserResponse.newBuilder()
                    .setUser(GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups()))
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getUserById] error: {}", e.getMessage(), e);
            UserResponse response = UserResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getUserById] error: " + e.getMessage())
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getUserByUsername(GetUserByUsernameRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserByUsername] request: {}", request);
            var userResponse = userService.getUserByUsername(request.getUsername());
            UserResponse response = UserResponse.newBuilder()
                    .setUser(GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups()))
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getUserByUsername] error: {}", e.getMessage(), e);
            UserResponse response = UserResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getUserByUsername] error: " + e.getMessage())
                    .build();

            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Transactional
    @Override
    public void getUserByEmail(GetUserByEmailRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserByEmail] request: {}", request);
            var userResponse = userService.getUserByEmail(request.getEmail());
            UserResponse response = UserResponse.newBuilder()
                    .setUser(GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups()))
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getUserByEmail] error: {}", e.getMessage(), e);
            UserResponse response = UserResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getUserByEmail] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
