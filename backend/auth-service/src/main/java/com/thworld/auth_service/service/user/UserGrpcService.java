package com.thworld.auth_service.service.user;

import com.thworld.common_service.proto.user.v1.User;
import reactor.core.publisher.Mono;

import java.util.UUID;

public interface UserGrpcService {
    Mono<User> getUserById(UUID id);

    Mono<User> getUserByUsername(String username);

    Mono<User> getUserByEmail(String email);

    Mono<String> resetPassword(String email);

}
