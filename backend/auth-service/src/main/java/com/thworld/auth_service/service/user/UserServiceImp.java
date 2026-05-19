package com.thworld.auth_service.service.user;

import com.thworld.auth_service.dto.user.UserCreateForm;
import com.thworld.auth_service.dto.user.UserFilter;
import com.thworld.auth_service.dto.user.UserUpdateForm;
import com.thworld.auth_service.dto.user.UserDetails;
import com.thworld.auth_service.dto.user.UserResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
//import com.thworld.auth_service.repository.UserBranchRepository;
import com.thworld.auth_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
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
    //private final UserBranchRepository userBranchRepository;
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
            throw new AuthException(e.getMessage());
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
                .orElseThrow(() -> new AuthException("User not found with id: " + id));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByUsername(String username) {
        log.info("Getting user by username: {}", username);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new AuthException("User not found with username: " + username));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByEmail(String email) {
        log.info("Getting user by email: {}", email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AuthException("User not found with email: " + email));
        return UserDetails.toDTO(user);
    }

    @Override
    public User create(UserCreateForm form) {
        log.info("Creating user with username: {}", form.getUsername());

        // Check if username already exists
        if (existsByUsername(form.getUsername())) {
            throw new AuthException("Username already exists: " + form.getUsername());
        }

        if (existsByEmail(form.getEmail())) {
            throw new AuthException("Email already exists: " + form.getEmail());
        }

        try {
            User user = UserCreateForm.toEntity(form);
            // Encode password
            user.setPassword(passwordEncoder.encode(form.getPassword()));
            return userRepository.save(user);
        } catch (Exception e) {
            log.error("Failed to createAndReturnDTO user [{}] : {}", form.getUsername(), e.getMessage(), e);
            throw new AuthException("Failed to createAndReturnDTO user: " + e.getMessage());
        }
    }

    @Override
    public User update(UUID id, UserUpdateForm form) {
        try {
            log.info("Updating user with id: {}", id);
            User user = userRepository.findById(id)
                    .orElseThrow(() -> new AuthException("User not found with id: " + id));

            user.setFullName(form.getFullName());
            user.setPhone(form.getPhone());
            user.setAvatarUrl(form.getAvatarUrl());

            ActiveStatus activeStatus = ActiveStatus.fromId(form.getStatus());
            if (activeStatus == null) {
                throw new AuthException("Invalid status: " + form.getStatus());
            }
            user.setStatus(activeStatus);

            return userRepository.save(user);
        } catch (Exception e) {
            log.error("Failed to updateAndReturnDTO user [{}] : {}", id, e.getMessage(), e);
            throw new AuthException("Failed to updateAndReturnDTO user: " + e.getMessage());
        }
    }

    @Transactional
    @Override
    public UserResponse createAndReturnDTO(UserCreateForm form) {
        try {
            return UserResponse.toDTO(create(form));
        } catch (Exception e) {
            throw new AuthException(e.getMessage());
        }
    }

    @Transactional
    @Override
    public UserResponse updateAndReturnDTO(UUID id, UserUpdateForm form) {
        try {
            return UserResponse.toDTO(update(id, form));
        } catch (Exception e) {
            throw new AuthException(e.getMessage());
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
            throw new AuthException("User not found with id: " + id);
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
