package com.thworld.scheduling_service.service.user;

import com.thworld.grpc.entity.v1.User;

import java.util.Optional;
import java.util.UUID;

public interface UserGrpcService {

    Optional<User> getUserById(UUID id, boolean withRoleGroups);
    Optional<User> getUserByUsername(String username, boolean withRoleGroups);
    Optional<User> getUserByEmail(String email, boolean withRoleGroups);

    void evictUserById(UUID id);
    void evictUserByUsername(String username);
    void evictUserByEmail(String email);
    void evictAllUserCaches();
}
