package com.thworld.common_service.service.user;

import com.thworld.common_service.dto.request.user.UserCreateForm;
import com.thworld.common_service.dto.request.user.UserFilter;
import com.thworld.common_service.dto.request.user.UserUpdateForm;
import com.thworld.common_service.dto.response.user.UserDetails;
import com.thworld.common_service.dto.response.user.UserResponse;
import com.thworld.common_service.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface UserService {
    Page<UserResponse> getAll(Pageable pageable, UserFilter userFilter);

    List<UserResponse> getAll();

    User getUserById(UUID id);

    User getUserByUsername(String username);

    User getUserByEmail(String email);

    UserDetails getUserDetailsById(UUID id);

    UserDetails getUserDetailsByUsername(String username);

    UserDetails getUserDetailsByEmail(String email);

    UserResponse create(UserCreateForm form);

    UserResponse update(UUID id, UserUpdateForm form);

    boolean existsById(UUID id);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    void delete(UUID id);
}
