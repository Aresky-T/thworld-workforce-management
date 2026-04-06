package com.thworld.common_service.grpc.services;

import com.google.protobuf.Timestamp;
import com.thworld.common_service.dto.request.user.UserCreateForm;
import com.thworld.common_service.dto.response.user.UserDetails;
import com.thworld.common_service.entity.Group;
import com.thworld.common_service.proto.enumerate.ActiveStatus;
import com.thworld.common_service.proto.optional.OptionalActiveStatus;
import com.thworld.common_service.proto.optional.OptionalString;
import com.thworld.common_service.proto.optional.OptionalTimestamp;
import com.thworld.common_service.proto.optional.OptionalUUID;
import com.thworld.common_service.proto.user.v1.*;
import com.thworld.common_service.service.user.UserService;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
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
                    .email(request.getEmail())
                    .password(request.getPassword())
                    .fullName(request.getFullName())
                    .branchCode(request.getBranchCode())
                    .build();

            var userResponse = userService.create(userCreateForm);
            UserResponse response = UserResponse.newBuilder()
                    .setUser(buildUser(userResponse))
                    .setSuccess(true)
                    .setMessage("User created successfully")
                    .build();
            responseObserver.onNext(response);
            responseObserver.onCompleted();
        } catch (Exception e) {
            log.error("[createUser] error", e);
            UserResponse response = UserResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Failed to create user: " + e.getMessage())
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
                    .setUser(buildUser(userResponse))
                    .setSuccess(true)
                    .setMessage("User found successfully")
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
                    .setUser(buildUser(userResponse))
                    .setSuccess(true)
                    .setMessage("User found successfully")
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
                    .setUser(buildUser(userResponse))
                    .setSuccess(true)
                    .setMessage("User found successfully")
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

    private static User buildUser(com.thworld.common_service.dto.response.user.UserResponse userResponse) {
        return User.newBuilder()
                .setUsername(userResponse.getUsername())
                .setEmail(buildOptionalString(userResponse.getEmail()))
                .setFullName(buildOptionalString(userResponse.getFullName()))
                .setBranchId(buildOptionalUUID(userResponse.getBranchId()))
                .setCreatedAt(convertLocalDateTimeToProtobufTimestamp(userResponse.getCreatedAt()))
                .setCreatedBy(userResponse.getCreatedBy())
                .build();
    }

    public static User buildUser(com.thworld.common_service.entity.User user) {
        ActiveStatus activeStatus = user.getStatus() == null ? null
                : com.thworld.common_service.enumerate.ActiveStatus.ACTIVE.equals(user.getStatus())
                ? ActiveStatus.ACTIVE : ActiveStatus.DEACTIVE;

        return User.newBuilder()
                .setId(user.getId().toString())
                .setUsername(user.getUsername())
                .setPassword(user.getPassword())
                .setEmail(buildOptionalString(user.getEmail()))
                .setFullName(buildOptionalString(user.getFullName()))
                .setBranchId(buildOptionalUUID(user.getBranchId()))
                .setCreatedAt(convertLocalDateTimeToProtobufTimestamp(user.getCreatedAt()))
                .setCreatedBy(user.getCreatedBy())
                .setModifiedAt(buildOptionalTimestamp(user.getModifiedAt()))
                .setModifiedBy(buildOptionalString(user.getModifiedBy()))
                .setStatus(buildOptionalActive(activeStatus))
                .addAllRoles(user.getGroups().stream().map(Group::getCode).toList())
                .build();
    }

    private static Timestamp convertLocalDateTimeToProtobufTimestamp(LocalDateTime localDateTime) {
        // Convert LocalDateTime to Instant using a specific ZoneOffset
        // ZoneOffset.UTC is used here, assuming the protobuf timestamp should be in UTC.
        // You can use ZoneId.systemDefault() for the system's local time zone.
        Instant instant = localDateTime.toInstant(ZoneOffset.UTC);

        // Alternatively, you can build it manually:
        return Timestamp.newBuilder()
            .setSeconds(instant.getEpochSecond())
            .setNanos(instant.getNano())
            .build();
    }

    private static OptionalString buildOptionalString(String string) {
        if (string == null) {
            return OptionalString.newBuilder().build();
        }
        return OptionalString.newBuilder().setValue(string).build();
    }

    private static OptionalUUID buildOptionalUUID(UUID uuid) {
        if (uuid == null) {
            return OptionalUUID.newBuilder().build();
        }
        return OptionalUUID.newBuilder().setValue(uuid.toString()).build();
    }

    private static OptionalUUID buildOptionalUUID(String uuidStr) {
        if (uuidStr == null) {
            return OptionalUUID.newBuilder().build();
        }
        return OptionalUUID.newBuilder().setValue(uuidStr).build();
    }

    private static OptionalTimestamp buildOptionalTimestamp(LocalDateTime timestamp) {
        if (timestamp == null) {
            return OptionalTimestamp.newBuilder().build();
        }
        return OptionalTimestamp.newBuilder()
                .setValue(convertLocalDateTimeToProtobufTimestamp(timestamp)).build();
    }

    private static OptionalActiveStatus buildOptionalActive(ActiveStatus activeStatus) {
        if (activeStatus == null) {
            return OptionalActiveStatus.newBuilder().build();
        }
        return OptionalActiveStatus.newBuilder().setValue(activeStatus).build();
    }
}
