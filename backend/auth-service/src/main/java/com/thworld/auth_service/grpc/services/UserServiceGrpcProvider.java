package com.thworld.auth_service.grpc.services;

import com.thworld.auth_service.dto.user.UserCreateForm;
import com.thworld.auth_service.grpc.GeneralGrpcResources;
import com.thworld.auth_service.service.user.UserService;
import com.thworld.auth_service.service.mail.AuthMailService;
import com.thworld.grpc.service.v1.user.*;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class UserServiceGrpcProvider extends UserServiceGrpc.UserServiceImplBase {

    private final UserService userService;
    private final AuthMailService authMailService;
    private final TransactionTemplate transactionTemplate;

    @Override
    public void createUser(CreateUserRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[createUser] request: {}", request);

            UserCreateForm userCreateForm = UserCreateForm.builder()
                    .username(request.getUsername())
                    .password(request.getPassword())
                    .email(request.getEmail())
                    .fullName(request.getFullName())
                    .phone(request.getPhone())
                    .build();

            var user = userService.create(userCreateForm);

            try {
                authMailService.sendOnboardEmail(
                        user.getEmail(),
                        user.getFullName(),
                        user.getUsername(),
                        request.getPassword());
            } catch (Exception e) {
                log.error("Failed to automatically send onboard email to {}", user.getEmail(), e);
            }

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

    @Override
    public void getUserById(GetUserByIdRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserById] request: {}", request);
            var protoUser = transactionTemplate.execute(status -> {
                var userResponse = userService.getUserById(UUID.fromString(request.getId().getValue()));
                return GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups());
            });
            UserResponse response = UserResponse.newBuilder()
                    .setUser(protoUser)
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

    @Override
    public void getUserByUsername(GetUserByUsernameRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserByUsername] request: {}", request);
            var protoUser = transactionTemplate.execute(status -> {
                var userResponse = userService.getUserByUsername(request.getUsername());
                return GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups());
            });
            UserResponse response = UserResponse.newBuilder()
                    .setUser(protoUser)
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

    @Override
    public void getUserByEmail(GetUserByEmailRequest request, StreamObserver<UserResponse> responseObserver) {
        try {
            log.info("[getUserByEmail] request: {}", request);
            var protoUser = transactionTemplate.execute(status -> {
                var userResponse = userService.getUserByEmail(request.getEmail());
                return GeneralGrpcResources.convertUserToProto(userResponse, request.getWithRoleGroups());
            });
            UserResponse response = UserResponse.newBuilder()
                    .setUser(protoUser)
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

    @Override
    public void getUsersByGroupCodes(GroupCodesRequest request, StreamObserver<UserListResponse> responseObserver) {
        try {
            log.info("[getUsersByGroupCodes] request: {}", request);
            List<String> groupCodes = request.getGroupCodesList().stream().toList();
            var users = userService.getUsersByGroupCodes(groupCodes);
            var grpcUsers = users.stream()
                    .map(user -> GeneralGrpcResources.convertUserToProto(user, false))
                    .toList();

            UserListResponse response = UserListResponse.newBuilder()
                    .addAllUsers(grpcUsers)
                    .setSuccess(true)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getUsersByGroupCodes] error: {}", e.getMessage(), e);
            UserListResponse response = UserListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getUsersByGroupCodes] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }

    @Override
    public void getUsersGroupedByGroupCodes(GroupCodesRequest request,
            StreamObserver<GroupedUserListResponse> responseObserver) {
        try {
            log.info("[getUsersGroupedByGroupCodes] request: {}", request);
            List<String> groupCodes = request.getGroupCodesList().stream().toList();
            var usersMap = userService.getUsersGroupedByGroupCodes(groupCodes);
            List<GroupUsersEntry> groupUsersEntries = usersMap.entrySet()
                    .stream()
                    .map(entry -> {
                        String groupCode = entry.getKey();
                        List<com.thworld.auth_service.entity.User> groupUsers = entry.getValue();
                        List<com.thworld.grpc.entity.v1.User> grpcUsers = groupUsers.stream()
                                .map(GeneralGrpcResources::convertUserToProto).toList();
                        return GroupUsersEntry.newBuilder().setGroupCode(groupCode).addAllUsers(grpcUsers).build();
                    })
                    .toList();

            GroupedUserListResponse response = GroupedUserListResponse.newBuilder()
                    .addAllEntries(groupUsersEntries)
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[getUsersGroupedByGroupCodes] error: {}", e.getMessage(), e);
            GroupedUserListResponse response = GroupedUserListResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("[getUsersGroupedByGroupCodes] error: " + e.getMessage())
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        }
    }
}
