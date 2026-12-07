package com.thworld.common_service.service.user;

import com.thworld.common_service.config.GrpcConfig;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.security.SecurityResources;
import com.thworld.grpc.entity.v1.User;
import com.thworld.grpc.service.v1.user.*;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserGrpcServiceImp implements UserGrpcService {
    private static final String USER_IDS_GROUPED_BY_GROUP_CODES_CACHE = "userIdsGroupedByGroupCodes";
    private static final String USERS_BY_GROUPS_CACHE = "usersByGroupCodes";

    private final GrpcConfig grpcConfig;
    private final CaffeineCacheManager caffeineCacheManager;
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
    @Cacheable(
            cacheManager = "caffeineCacheManager",
            cacheNames = "userById",
            key = "#id + ':' + #withRoleGroups"
    )
    public Optional<User> getUserById(UUID id, boolean withRoleGroups) {
        try {
            GetUserByIdRequest request = GetUserByIdRequest.newBuilder()
                    .setId(GeneralGrpcResources.buildUUID(id))
                    .setWithRoleGroups(withRoleGroups)
                    .build();
            UserResponse response = getUserServiceStub().getUserById(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new CommonException("[User gRPC] getUserById failed: " + e.getMessage());
        }
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager",
            cacheNames = "userByUsername",
            key = "#username + ':' + #withRoleGroups"
    )
    public Optional<User> getUserByUsername(String username, boolean withRoleGroups) {
        try {
            GetUserByUsernameRequest request = GetUserByUsernameRequest.newBuilder()
                    .setUsername(username).setWithRoleGroups(withRoleGroups).build();
            UserResponse response = getUserServiceStub().getUserByUsername(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new CommonException("[User gRPC] getUserByUsername failed: " + e.getMessage());
        }
    }

    @Override
    @Cacheable(
            cacheManager = "caffeineCacheManager",
            cacheNames = "userByEmail",
            key = "#email + ':' + #withRoleGroups"
    )
    public Optional<User> getUserByEmail(String email, boolean withRoleGroups) {
        try {
            GetUserByEmailRequest request = GetUserByEmailRequest.newBuilder()
                    .setEmail(email).setWithRoleGroups(withRoleGroups).build();
            UserResponse response = getUserServiceStub().getUserByEmail(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new CommonException("[User gRPC] getUserByEmail failed: " + e.getMessage());
        }
    }

    @Override
    public Optional<User> createUserByStaff(com.thworld.common_service.entity.Staff staff) {
        try {
            String randomPassword = SecurityResources.generateRandomPassword();
            log.info("Generating random password for staff: {} is done", staff.getCode());
            CreateUserRequest request = CreateUserRequest.newBuilder()
                    .setUsername(staff.getCode())
                    .setEmail(staff.getEmail())
                    .setPassword(randomPassword)
                    .setFullName(staff.getFullName())
                    .build();
            UserResponse response = getUserServiceStub().createUser(request);
            return (response != null && response.hasUser()) ? Optional.of(response.getUser()) : Optional.empty();
        } catch (Exception e) {
            throw new CommonException("[User gRPC] createUserByStaff failed: " + e.getMessage());
        }
    }

    @Override
    public List<User> getUsersByGroupCodes(List<String> groupCodes) {
        try {
            GroupCodesRequest request = GroupCodesRequest.newBuilder()
                    .addAllGroupCodes(groupCodes).build();
            UserListResponse response = getUserServiceStub().getUsersByGroupCodes(request);
            return response.getUsersList();
        } catch (Exception e) {
            throw new CommonException("[User gRPC] getUsersByGroupCodes failed: " + e.getMessage());
        }
    }

    @Override
    public Map<String, List<User>> getUsersGroupedByGroupCodes(List<String> groupCodes) {
        Map<String, List<User>> result = new java.util.LinkedHashMap<>();
        var usersByGroupCodes = fetchGrpcGroupUserEntries(sort(groupCodes));
        for (GroupUsersEntry entry : usersByGroupCodes) {
            String groupCode = entry.getGroupCode();
            List<User> grpcUsers = entry.getUsersList();
            result.put(groupCode, grpcUsers);
        }
        return result;
    }

    @Override
    public Map<String, List<java.util.UUID>> getUserIdsGroupedByGroupCodes(List<String> groupCodes) {
        Map<String, List<java.util.UUID>> result = new java.util.LinkedHashMap<>();
        var usersByGroupCodes = fetchGrpcGroupUserEntries(sort(groupCodes));
        for (GroupUsersEntry entry : usersByGroupCodes) {
            String groupCode = entry.getGroupCode();
            result.put(groupCode, entry.getUsersList().stream()
                    .map(user -> java.util.UUID.fromString(user.getId()))
                    .distinct().toList());
        }
        return result;
    }

    private List<GroupUsersEntry> fetchGrpcGroupUserEntries (List<String> groupCodes) {
        Cache cache = Objects.requireNonNull(
                caffeineCacheManager.getCache(USERS_BY_GROUPS_CACHE),
                "Cache not configured: " + USERS_BY_GROUPS_CACHE
        );
        return cache.get(groupCodes, () -> {
            try {
                GroupCodesRequest request = GroupCodesRequest.newBuilder()
                        .addAllGroupCodes(groupCodes).build();
                GroupedUserListResponse response = getUserServiceStub().getUsersGroupedByGroupCodes(request);
                return response.getEntriesList().stream().toList();
            } catch (Exception e) {
                throw new CommonException("[User Grpc] getUsersGroupedByGroupCodes failed: " + e.getMessage());
            }
        });
    }

    private UserServiceGrpc.UserServiceBlockingStub getUserServiceStub() {
        long deadlineMs = Optional.ofNullable(grpcConfig.getAuthService().getDeadlineMs())
                .filter(d -> d > 0)
                .orElse(3000L);
        return UserServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(deadlineMs, TimeUnit.MILLISECONDS);
    }

    private List<String> sort(List<String> values) {
        return values.stream()
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .toList();
    }
}
