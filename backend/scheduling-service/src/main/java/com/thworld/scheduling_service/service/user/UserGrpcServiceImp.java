package com.thworld.scheduling_service.service.user;

import com.thworld.grpc.entity.v1.User;
import com.thworld.grpc.service.v1.user.*;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.scheduling_service.cache.UserCacheKey;
import com.thworld.scheduling_service.config.GrpcConfig;
import com.thworld.scheduling_service.exception.SchedulingException;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserGrpcServiceImp implements UserGrpcService {
    private static final String CACHE_USER_BY_ID = "userById";
    private static final String CACHE_USER_BY_USERNAME = "userByUsername";
    private static final String CACHE_USER_BY_EMAIL = "userByEmail";

    private final GrpcConfig grpcConfig;
    private ManagedChannel channel;
    private final CacheManager caffeineCacheManager;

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
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_USER_BY_ID,
            key = "new com.thworld.scheduling_service.cache.UserCacheKey(#id, null, null, #withRoleGroups)"
    )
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
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_USER_BY_USERNAME,
            key = "new com.thworld.scheduling_service.cache.UserCacheKey(null, #username, null, #withRoleGroups)"
    )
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
    @Cacheable(
            cacheManager = "caffeineCacheManager", cacheNames = CACHE_USER_BY_EMAIL,
            key = "new com.thworld.scheduling_service.cache.UserCacheKey(null, null, #email, #withRoleGroups)"
    )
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
    @SuppressWarnings("unchecked")
    public void evictUserById(UUID id) {
        Cache cache = caffeineCacheManager.getCache(CACHE_USER_BY_ID);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<UserCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.userId() != null)
                    .filter(key -> key.userId().equals(id))
                    .forEach(cache::evict);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictUserByUsername(String username) {
        Cache cache = caffeineCacheManager.getCache(CACHE_USER_BY_USERNAME);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<UserCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.username() != null)
                    .filter(key -> key.username().equals(username))
                    .forEach(cache::evict);
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public void evictUserByEmail(String email) {
        Cache cache = caffeineCacheManager.getCache(CACHE_USER_BY_EMAIL);
        if (cache != null) {
            ((com.github.benmanes.caffeine.cache.Cache<UserCacheKey, Object>) cache.getNativeCache()).asMap()
                    .keySet().stream()
                    .filter(key -> key.email() != null)
                    .filter(key -> key.email().equals(email))
                    .forEach(cache::evict);
        }
    }

    @Override
    public void evictAllUserCaches() {
        caffeineCacheManager.getCache(CACHE_USER_BY_ID);
        caffeineCacheManager.getCache(CACHE_USER_BY_USERNAME);
        caffeineCacheManager.getCache(CACHE_USER_BY_EMAIL);
    }

    private void clearCache(String cacheName) {
        Cache cache = caffeineCacheManager.getCache(cacheName);
        if (cache != null) {
            cache.clear();
            log.debug("Cleared cache: {}", cacheName);
        }
    }

    private UserServiceGrpc.UserServiceBlockingStub getUserServiceStub() {
        long deadlineMs = Optional.ofNullable(grpcConfig.getAuthService().getDeadlineMs())
                .filter(d -> d > 0)
                .orElse(3000L);
        return UserServiceGrpc.newBlockingStub(channel)
                .withDeadlineAfter(deadlineMs, TimeUnit.MILLISECONDS);
    }
}
