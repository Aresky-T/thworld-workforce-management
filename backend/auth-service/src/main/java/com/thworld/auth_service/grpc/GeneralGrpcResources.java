package com.thworld.auth_service.grpc;

import com.google.protobuf.Timestamp;
import com.thworld.grpc.entity.v1.ApiConnection;
import com.thworld.grpc.entity.v1.Group;
import com.thworld.grpc.entity.v1.User;
import com.thworld.grpc.enumerate.*;
import com.thworld.grpc.optional.*;
import com.thworld.grpc.uuid.Uuid;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

public class GeneralGrpcResources {

    public static Uuid.UUID buildUUID(java.util.UUID id) {
        return buildUUID(id == null ? null : id.toString());
    }

    public static Uuid.UUID buildUUID(String id) {
        return id == null ? Uuid.UUID.newBuilder().build()
                : Uuid.UUID.newBuilder().setValue(id).build();
    }

    public static Uuid.OptionalUUID buildOptionalUUID(java.util.UUID uuid) {
        if (uuid == null) {
            return Uuid.OptionalUUID.newBuilder().build();
        }
        return Uuid.OptionalUUID.newBuilder()
                .setValue(Uuid.UUID.newBuilder().setValue(uuid.toString()).build())
                .build();
    }

    public static Uuid.OptionalUUID buildOptionalUUID(String uuidStr) {
        return buildOptionalUUID(uuidStr == null ? null : UUID.fromString(uuidStr));
    }

    public static OptionalString buildOptionalString(String string) {
        if (string == null) {
            return OptionalString.newBuilder().build();
        }
        return OptionalString.newBuilder().setValue(string).build();
    }

    public static OptionalInteger buildOptionalInteger(Integer integer) {
        return integer == null
                ? OptionalInteger.newBuilder().build()
                : OptionalInteger.newBuilder().setValue(integer).build();
    }

    public static OptionalActiveStatus buildOptionalActiveStatus(com.thworld.auth_service.enumerate.ActiveStatus activeStatus) {
        ActiveStatus activeStatusProto = switch (activeStatus) {
            case ACTIVE -> ActiveStatus.ACTIVE;
            case DEACTIVE -> ActiveStatus.DEACTIVE;
            case null -> null;
        };

        return buildOptionalActiveStatus(activeStatusProto);
    }

    public static OptionalActiveStatus buildOptionalActiveStatus(ActiveStatus activeStatus) {
        if (activeStatus == null) {
            return OptionalActiveStatus.newBuilder().build();
        }
        return OptionalActiveStatus.newBuilder().setValue(activeStatus).build();
    }

    public static ActiveStatus buildActiveStatus(com.thworld.auth_service.enumerate.ActiveStatus status) {
        return switch (status) {
            case ACTIVE -> ActiveStatus.ACTIVE;
            case DEACTIVE -> ActiveStatus.DEACTIVE;
            case null -> null;
        };
    }

    public static OptionalTimestamp buildOptionalTimestamp(LocalDateTime timestamp) {
        if (timestamp == null) {
            return OptionalTimestamp.newBuilder().build();
        }
        return OptionalTimestamp.newBuilder()
                .setValue(convertLocalDateTimeToProtobufTimestamp(timestamp)).build();
    }

    public static OptionalActiveStatus buildOptionalActive(ActiveStatus activeStatus) {
        if (activeStatus == null) {
            return OptionalActiveStatus.newBuilder().build();
        }
        return OptionalActiveStatus.newBuilder().setValue(activeStatus).build();
    }

    public static OptionalApiMethod buildOptionalApiMethod(com.thworld.auth_service.enumerate.ApiMethod method) {
        if (method == null) {
            return OptionalApiMethod.newBuilder().build();
        }

        ApiMethod apiMethod = switch (method) {
            case GET -> ApiMethod.GET;
            case POST -> ApiMethod.POST;
            case PUT -> ApiMethod.PUT;
            case PATCH -> ApiMethod.PATCH;
            case DELETE -> ApiMethod.DELETE;
            case OPTIONS -> ApiMethod.OPTIONS;
        };

        return OptionalApiMethod.newBuilder().setValue(apiMethod).build();
    }

    public static OptionalApiMethod buildOptionalApiMethod(ApiMethod apiMethod) {
        if (apiMethod == null) {
            return OptionalApiMethod.newBuilder().build();
        }

        return OptionalApiMethod.newBuilder().setValue(apiMethod).build();
    }

    public static Timestamp convertLocalDateTimeToProtobufTimestamp(LocalDateTime localDateTime) {
        Instant instant = localDateTime.toInstant(ZoneOffset.UTC);
        return Timestamp.newBuilder()
                .setSeconds(instant.getEpochSecond())
                .setNanos(instant.getNano())
                .build();
    }

    public static ApiAccessLevel buildApiAccessLevel(com.thworld.auth_service.enumerate.ApiAccessLevel apiAccessLevel) {
        return switch (apiAccessLevel) {
            case PUBLIC -> ApiAccessLevel.PUBLIC;
            case AUTHENTICATED -> ApiAccessLevel.AUTHENTICATED;
            case BASED_ROLE -> ApiAccessLevel.BASED_ROLE;
        };
    }

    public static User convertUserToProto(com.thworld.auth_service.dto.user.UserResponse userResponse) {
        return User.newBuilder()
                .setId(userResponse.getId())
                .setUsername(userResponse.getUsername())
                .setEmail(buildOptionalString(userResponse.getEmail()))
                .setFullName(buildOptionalString(userResponse.getFullName()))
                .setCreatedAt(buildOptionalTimestamp(userResponse.getCreatedAt()))
                .setCreatedBy(buildOptionalString(userResponse.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(userResponse.getModifiedAt()))
                .setModifiedBy(buildOptionalString(userResponse.getModifiedBy()))
                .build();
    }

    public static User convertUserToProto(com.thworld.auth_service.entity.User user) {
        return convertUserToProto(user, false);
    }

    public static User convertUserToProto(com.thworld.auth_service.entity.User user, boolean withRoleGroups) {
        ActiveStatus activeStatus = user.getStatus() == null ? null
                : com.thworld.auth_service.enumerate.ActiveStatus.ACTIVE.equals(user.getStatus())
                ? ActiveStatus.ACTIVE : ActiveStatus.DEACTIVE;

        User.Builder userBuilder = User.newBuilder()
                .setId(user.getId().toString())
                .setUsername(user.getUsername())
                .setPassword(user.getPassword())
                .setEmail(buildOptionalString(user.getEmail()))
                .setFullName(buildOptionalString(user.getFullName()))
                .setCreatedAt(buildOptionalTimestamp(user.getCreatedAt()))
                .setCreatedBy(buildOptionalString(user.getCreatedBy()))
                .setModifiedAt(buildOptionalTimestamp(user.getModifiedAt()))
                .setModifiedBy(buildOptionalString(user.getModifiedBy()))
                .setStatus(buildOptionalActive(activeStatus));

        if (withRoleGroups) {
                userBuilder.addAllGroups(user.getGroups().stream().map(GeneralGrpcResources::convertGroupToProto).toList());
        }

        return userBuilder.build();
    }

    public static Group convertGroupToProto(com.thworld.auth_service.entity.Group group) {
        return Group.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(group.getId().toString()).build())
                .setCode(group.getCode())
                .setName(group.getName())
                .setFullAccessApi(group.getFullAccessApi())
                .setFullAccessView(group.getFullAccessView())
                .setDescription(buildOptionalString(group.getDescription()))
                .setCreatedBy(buildOptionalString(group.getCreatedBy()))
                .setCreatedAt(buildOptionalTimestamp(group.getCreatedAt()))
                .setModifiedBy(buildOptionalString(group.getModifiedBy()))
                .setModifiedAt(buildOptionalTimestamp(group.getModifiedAt()))
                .build();
    }

    public static ApiConnection convertApiConnectionToProto(com.thworld.auth_service.entity.ApiConnection apiConnection) {
        return ApiConnection.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(apiConnection.getId().toString()).build())
                .setEndpoint(apiConnection.getEndpoint())
                .setAccessLevel(buildApiAccessLevel(apiConnection.getAccessLevel()))
                .setMethod(buildOptionalApiMethod(apiConnection.getMethod()))
                .setDescription(buildOptionalString(apiConnection.getDescription()))
                .addAllGroups(apiConnection.getGroups().stream().map(GeneralGrpcResources::convertGroupToProto).toList())
                .setService(apiConnection.getService() != null ? apiConnection.getService() : "")
                .setController(apiConnection.getController() != null ? apiConnection.getController() : "")
                .build();
    }
}
