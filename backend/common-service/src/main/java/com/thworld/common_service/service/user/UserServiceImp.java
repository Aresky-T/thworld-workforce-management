package com.thworld.common_service.service.user;

import com.thworld.common_service.dto.request.user.UserCreateForm;
import com.thworld.common_service.dto.request.user.UserFilter;
import com.thworld.common_service.dto.request.user.UserUpdateForm;
import com.thworld.common_service.dto.response.user.UserDetails;
import com.thworld.common_service.dto.response.user.UserResponse;
import com.thworld.common_service.entity.User;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.UserBranchRepository;
import com.thworld.common_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImp implements UserService {

    private final UserRepository userRepository;
    private final UserBranchRepository userBranchRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public Page<UserResponse> getAll(Pageable pageable, UserFilter userFilter) {
        try {
            Specification<User> spec = buildSpecification(userFilter);
            Page<User> pageResult = userRepository.findAll(spec, pageable);
            List<UserResponse> content = pageResult.getContent().stream()
                    .map(UserResponse::toDTO)
                    .toList();
            return new PageImpl<>(content, pageable, pageResult.getTotalElements());
        } catch (Exception e) {
            log.error("Failed to get all users: {}", e.getMessage(), e);
            throw new CommonException(e.getMessage());
        }
    }

    @Override
    public List<UserResponse> getAll() {
        log.info("Getting all users");
        return userRepository.findAll().stream()
                .map(UserResponse::toDTO)
                .toList();
    }

    @Override
    public User getUserById(UUID id) {
        return userRepository.findById(id).orElse(null);
    }

    @Override
    public User getUserByUsername(String username) {
        return userRepository.findByUsername(username).orElse(null);
    }

    @Override
    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email).orElse(null);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsById(UUID id) {
        log.info("Getting user by id: {}", id);
        User user = userRepository.findById(id)
                .orElseThrow(() -> new CommonException("User not found with id: " + id));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByUsername(String username) {
        log.info("Getting user by username: {}", username);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new CommonException("User not found with username: " + username));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByEmail(String email) {
        log.info("Getting user by email: {}", email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new CommonException("User not found with email: " + email));
        return UserDetails.toDTO(user);
    }

    @Transactional
    @Override
    public UserResponse create(UserCreateForm form) {
        log.info("Creating user with username: {}", form.getUsername());

        // Check if username already exists
        if (existsByUsername(form.getUsername())) {
            throw new CommonException("Username already exists: " + form.getUsername());
        }

        if (existsByEmail(form.getEmail())) {
            throw new CommonException("Email already exists: " + form.getEmail());
        }

        try {
            User user = UserCreateForm.toEntity(form);

            // Handle set user branch if exists
            if (form.getBranchCode() != null) {
                userBranchRepository.findByCode(form.getBranchCode()).ifPresent(user::setBranch);
            }

            // Encode password
            user.setPassword(passwordEncoder.encode(form.getPassword()));

            User saved = userRepository.save(user);
            return UserResponse.toDTO(saved);
        } catch (Exception e) {
            log.error("Failed to create user [{}] : {}", form.getUsername(), e.getMessage(), e);
            throw new CommonException("Failed to create user: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public UserResponse update(UUID id, UserUpdateForm form) {
        try {
            log.info("Updating user with id: {}", id);
            User user = userRepository.findById(id)
                    .orElseThrow(() -> new CommonException("User not found with id: " + id));

            user.setFullName(form.getFullName());
            user.setPhone(form.getPhone());
            user.setAvatarUrl(form.getAvatarUrl());

            if (form.getBranchCode() != null) {
                userBranchRepository.findByCode(form.getBranchCode()).ifPresent(user::setBranch);
            }

            User saved = userRepository.save(user);
            return UserResponse.toDTO(saved);
        } catch (Exception e) {
            log.error("Failed to update user [{}] : {}", id, e.getMessage(), e);
            throw new CommonException("Failed to update user: " + e.getMessage());
        }
    }

    @Override
    public boolean existsById(UUID id) {
        return userRepository.existsById(id);
    }

    @Override
    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username);
    }

    @Override
    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting user with id: {}", id);
        if (!userRepository.existsById(id)) {
            throw new CommonException("User not found with id: " + id);
        }
        userRepository.deleteById(id);
    }

    private Specification<User> buildSpecification(UserFilter userFilter) {
        return (root, query, criteriaBuilder) -> {
            if (userFilter == null) {
                return criteriaBuilder.conjunction();
            }

            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();

            if (StringUtils.hasText(userFilter.getUsername())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("username")),
                        "%" + userFilter.getUsername().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(userFilter.getEmail())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("email")),
                        "%" + userFilter.getEmail().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(userFilter.getBranchCode())) {
                predicates.add(criteriaBuilder.equal(
                        root.join("branch").get("code"),
                        userFilter.getBranchCode()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
