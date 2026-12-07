package com.thworld.auth_service.service.user;

import com.thworld.auth_service.dto.user.UserCreateForm;
import com.thworld.auth_service.dto.user.UserFilter;
import com.thworld.auth_service.dto.user.UserUpdateForm;
import com.thworld.auth_service.dto.user.UserDetails;
import com.thworld.auth_service.dto.user.UserResponse;
import com.thworld.auth_service.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface UserService {
    Page<UserResponse> getAll(Pageable pageable, UserFilter userFilter);

    List<UserResponse> getAll();

    List<User> getUsersByGroupCodes(List<String> groupCodes);

    Map<String, List<User>> getUsersGroupedByGroupCodes(List<String> groupCodes);

    User getUserById(UUID id);

    User getUserByUsername(String username);

    User getUserByEmail(String email);

    User create(UserCreateForm form);

    User update(UUID id, UserUpdateForm form);

    UserDetails getUserDetailsById(UUID id);

    UserDetails getUserDetailsByUsername(String username);

    UserDetails getUserDetailsByEmail(String email);

    UserResponse createAndReturnDTO(UserCreateForm form);

    UserResponse updateAndReturnDTO(UUID id, UserUpdateForm form);

    boolean existsById(UUID id);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    User save(User user);

    void delete(UUID id);

    String regeneratePassword(UUID userId);

    void recordFailedLoginAttempt(UUID userId, LocalDateTime now, LocalDateTime resetThreshold, int maxAttempts, LocalDateTime lockUntil);
}
