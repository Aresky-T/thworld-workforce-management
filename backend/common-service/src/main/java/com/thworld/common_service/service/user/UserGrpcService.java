package com.thworld.common_service.service.user;

import com.thworld.grpc.entity.v1.User;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface UserGrpcService {

    Optional<User> getUserById(UUID id, boolean withRoleGroups);
    Optional<User> getUserByUsername(String username, boolean withRoleGroups);
    Optional<User> getUserByEmail(String email, boolean withRoleGroups);

    Optional<User> createUserByStaff(com.thworld.common_service.entity.Staff staff);

    List<User> getUsersByGroupCodes(List<String> groupCodes);
    Map<String, List<User>> getUsersGroupedByGroupCodes(List<String> groupCodes);
    Map<String, List<UUID>> getUserIdsGroupedByGroupCodes(List<String> groupCodes);
}
