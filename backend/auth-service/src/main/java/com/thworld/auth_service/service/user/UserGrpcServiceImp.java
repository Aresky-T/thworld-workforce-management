package com.thworld.auth_service.service.user;

import com.thworld.auth_service.config.GrpcConfig;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.common_service.proto.Uuid;
import com.thworld.common_service.proto.user.v1.*;
import io.grpc.ConnectivityState;
import io.grpc.ManagedChannel;
import io.grpc.ManagedChannelBuilder;
import io.grpc.StatusRuntimeException;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class UserGrpcServiceImp implements UserGrpcService {
    private static final Logger log = LoggerFactory.getLogger(UserGrpcServiceImp.class);
    private static final int MAX_RECONNECT_ATTEMPTS = 3;
    private static final long RECONNECT_DELAY_MS = 1000L;

    private final GrpcConfig grpcConfig;

    private ManagedChannel channel;
    private String lastKnownHost;
    private Integer lastKnownPort;
    private volatile int reconnectAttempts = 0;
    private final Object channelLock = new Object();

    @PostConstruct
    public void init() {
        String host = grpcConfig.getAccountService().getHost();
        Integer port = grpcConfig.getAccountService().getPort();
        if (host != null && port != null) {
            this.lastKnownHost = host;
            this.lastKnownPort = port;
            createChannel(host, port);
        } else {
            log.warn("gRPC host or port is null. Channel will not be initialized.");
        }
    }

    @PreDestroy
    public void destroy() {
        this.shutdownChannel();
    }

    private void createChannel(String host, Integer port) {
        synchronized (channelLock) {
            if (channel != null && !channel.isShutdown()) {
                channel.shutdown();
            }
            this.channel = ManagedChannelBuilder.forAddress(host, port)
                    .usePlaintext()
                    .keepAliveTime(30, TimeUnit.SECONDS)
                    .keepAliveTimeout(10, TimeUnit.SECONDS)
                    .keepAliveWithoutCalls(true)
                    .idleTimeout(5, TimeUnit.MINUTES)
                    .build();
            log.info("gRPC channel created for {}:{}", host, port);
        }
    }

    private void shutdownChannel() {
        if (channel != null && !channel.isShutdown()) {
            try {
                channel.shutdown().awaitTermination(5, TimeUnit.SECONDS);
                log.info("gRPC channel shutdown successfully");
            } catch (InterruptedException e) {
                log.error("Error shutting down gRPC channel: {}", e.getMessage());
                channel.shutdownNow();
                Thread.currentThread().interrupt();
            }
        }
    }

    private ReactorUserServiceGrpc.ReactorUserServiceStub initGrpcStub() {
        if (channel == null || channel.isShutdown() || channel.isTerminated()) {
            log.error("gRPC channel is not available. State: {}",
                    channel != null ? channel.getState(false) : "null");
            throw AuthException.FAILED_TO_CONNECT_ACCOUNT_SERVICE;
        }
        return ReactorUserServiceGrpc.newReactorStub(channel);
    }

    private void checkChannelState() {
        if (channel == null) {
            log.error("gRPC channel is null - account-service connection not configured");
            throw AuthException.FAILED_TO_CONNECT_ACCOUNT_SERVICE;
        }

        ConnectivityState state = channel.getState(true);
        if (state == ConnectivityState.TRANSIENT_FAILURE || state == ConnectivityState.SHUTDOWN) {
            log.error("gRPC channel in bad state: {}. Attempting reconnect...", state);
            reconnect();
        }
        log.debug("gRPC channel state: {}", state);
    }

    private void reconnect() {
        if (lastKnownHost == null || lastKnownPort == null) {
            log.error("Cannot reconnect: host/port not configured");
            throw AuthException.FAILED_TO_CONNECT_ACCOUNT_SERVICE;
        }

        if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
            log.error("Max reconnect attempts ({}) reached. Giving up.", MAX_RECONNECT_ATTEMPTS);
            reconnectAttempts = 0;
            throw AuthException.FAILED_TO_CONNECT_ACCOUNT_SERVICE;
        }

        synchronized (channelLock) {
            reconnectAttempts++;
            log.info("Reconnecting to gRPC service at {}:{} (attempt {}/{})",
                    lastKnownHost, lastKnownPort, reconnectAttempts, MAX_RECONNECT_ATTEMPTS);

            try {
                Thread.sleep(RECONNECT_DELAY_MS * reconnectAttempts);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw AuthException.FAILED_TO_CONNECT_ACCOUNT_SERVICE;
            }

            createChannel(lastKnownHost, lastKnownPort);

            ConnectivityState newState = channel.getState(true);
            if (newState != ConnectivityState.TRANSIENT_FAILURE && newState != ConnectivityState.SHUTDOWN) {
                log.info("Reconnect successful. Channel state: {}", newState);
                reconnectAttempts = 0;
            } else {
                log.warn("Reconnect attempt completed but channel still in bad state: {}", newState);
            }
        }
    }

    public void resetReconnectAttempts() {
        this.reconnectAttempts = 0;
    }

    @Override
    public Mono<User> getUserById(UUID id) {
        try {
            checkChannelState();
        } catch (AuthException e) {
            return Mono.error(e);
        }

        var userId = Uuid.UUID.newBuilder().setValue(id.toString()).build();
        Mono<GetUserByIdRequest> request = Mono
                .just(GetUserByIdRequest.newBuilder().setId(userId).build());

        return Mono.just(initGrpcStub())
                .flatMap(stub -> stub.getUserById(request))
                .flatMap(response -> {
                    if (response.getSuccess()) {
                        return Mono.just(response.getUser());
                    }

                    return Mono.error(new AuthException(response.getMessage()));
                })
                .doOnSuccess(user -> resetReconnectAttempts())
                .onErrorResume(StatusRuntimeException.class, err -> {
                    log.error("[getUserById] gRPC StatusRuntimeException: {} - {}",
                            err.getStatus().getCode(), err.getStatus().getDescription());
                    if (isRecoverableError(err)) {
                        log.warn("Recoverable error detected, attempting reconnect...");
                        tryReconnect();
                    }
                    return Mono.error(new AuthException("Failed to get user by id from account-service: " + err.getMessage()));
                })
                .onErrorResume(err -> {
                    log.error("[getUserById] failed: {}", err.getMessage(), err);
                    return Mono.error(new AuthException("Failed to get user by id from account-service: " + err.getMessage()));
                });
    }

    @Override
    public Mono<User> getUserByUsername(String username) {
        try {
            checkChannelState();
        } catch (AuthException e) {
            return Mono.error(e);
        }

        Mono<GetUserByUsernameRequest> request = Mono
                .just(GetUserByUsernameRequest.newBuilder().setUsername(username).build());

        return Mono.justOrEmpty(initGrpcStub())
                .flatMap(stub -> stub.getUserByUsername(request))
                .flatMap(response -> {
                    if (response.getSuccess()) {
                        return Mono.just(response.getUser());
                    }

                    return Mono.error(new AuthException(response.getMessage()));
                })
                .doOnSuccess(user -> resetReconnectAttempts())
                .onErrorResume(StatusRuntimeException.class, err -> {
                    log.error("[getUserByUsername] gRPC StatusRuntimeException: {} - {}",
                            err.getStatus().getCode(), err.getStatus().getDescription());
                    if (isRecoverableError(err)) {
                        log.warn("Recoverable error detected, attempting reconnect...");
                        tryReconnect();
                    }
                    return Mono.error(new AuthException("Failed to get user by username from account-service: " + err.getMessage()));
                })
                .onErrorResume(err -> {
                    log.error("[getUserByUsername] failed: {}", err.getMessage(), err);
                    return Mono.error(new AuthException("Failed to get user by username from account-service: " + err.getMessage()));
                });
    }

    @Override
    public Mono<User> getUserByEmail(String email) {
        try {
            checkChannelState();
        } catch (AuthException e) {
            return Mono.error(e);
        }

        Mono<GetUserByEmailRequest> request = Mono
                .just(GetUserByEmailRequest.newBuilder().setEmail(email).build());

        return Mono.justOrEmpty(initGrpcStub())
                .flatMap(stub -> stub.getUserByEmail(request))
                .flatMap(response -> {
                    if (response.getSuccess()) {
                        return Mono.just(response.getUser());
                    }

                    return Mono.error(new AuthException(response.getMessage()));
                })
                .doOnSuccess(user -> resetReconnectAttempts())
                .onErrorResume(StatusRuntimeException.class, err -> {
                    log.error("[getUserByEmail] gRPC StatusRuntimeException: {} - {}",
                            err.getStatus().getCode(), err.getStatus().getDescription());
                    if (isRecoverableError(err)) {
                        log.warn("Recoverable error detected, attempting reconnect...");
                        tryReconnect();
                    }
                    return Mono.error(new AuthException("Failed to get user by email from account-service: " + err.getMessage()));
                })
                .onErrorResume(err -> {
                    log.error("[getAccountByEmail] failed: {}", err.getMessage(), err);
                    return Mono.error(new AuthException("Failed to get user by email from account-service: " + err.getMessage()));
                });
    }

    private boolean isRecoverableError(StatusRuntimeException err) {
        return err.getStatus().getCode() == io.grpc.Status.Code.UNAVAILABLE
                || err.getStatus().getCode() == io.grpc.Status.Code.DEADLINE_EXCEEDED
                || err.getStatus().getCode() == io.grpc.Status.Code.RESOURCE_EXHAUSTED;
    }

    private void tryReconnect() {
        try {
            reconnect();
        } catch (AuthException e) {
            log.error("Reconnect failed: {}", e.getMessage());
        }
    }

    @Override
    public Mono<String> resetPassword(String email) {
        /*Mono<ResetPasswordRequest> request = Mono.just(ResetPasswordRequest.newBuilder().setEmail(email).build());

        return Mono.justOrEmpty(initUpdatingStub())
                .switchIfEmpty(Mono.error(new AuthException("Connect to account-service failed!")))
                .flatMap(stub -> stub.resetPassword(request))
                .map(ResetPasswordResponse::getNewPassword)
                .onErrorResume(StatusRuntimeException.class, err -> {
                    log.error("[resetPassword] gRPC StatusRuntimeException: {} - {}",
                            err.getStatus().getCode(), err.getStatus().getDescription());
                    return Mono.error(new AuthException("Failed to reset password: " + err.getMessage()));
                })
                .onErrorResume(err -> {
                    log.error("[resetPassword] failed: {}", err.getMessage(), err);
                    return Mono.error(new AuthException("Failed to reset password: " + err.getMessage()));
                });*/
        return Mono.empty();
    }
}
