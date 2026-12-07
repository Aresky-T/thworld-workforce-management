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
import com.thworld.auth_service.repository.UserGroupMappingRepository;
import com.thworld.auth_service.repository.UserRepository;
import com.thworld.auth_service.repository.UserSessionRepository;
import com.thworld.auth_service.service.softdelete.SoftDeleteServiceImp;
import com.thworld.auth_service.util.JpaSpecUtils;
import com.thworld.auth_service.util.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;

import static com.thworld.auth_service.util.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImp extends SoftDeleteServiceImp<User, UUID, UserRepository> implements UserService {

    private final UserRepository userRepository;
    //private final UserBranchRepository userBranchRepository;
    private final PasswordEncoder passwordEncoder;
    private final Messages messages;
    private final UserGroupMappingRepository userGroupMappingRepository;
    private final UserSessionRepository userSessionRepository;

    private static final Set<String> ALLOWED_USER_SORT_FIELDS = Set.of(
            "id", "username", "email", "fullName", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<UserResponse> getAll(Pageable pageable, UserFilter userFilter) {
        log.info("Getting users with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<User> spec = buildSpecification(userFilter);
        Page<User> pageResult = userRepository.findAll(spec, JpaSpecUtils.sanitizePageable(
                pageable,
                ALLOWED_USER_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "createdAt"),
                MAX_PAGE_SIZE
        ));
        return pageResult.map(UserResponse::toDTO);
    }

    @Override
    public List<UserResponse> getAll() {
        log.info("Getting all users");
        return userRepository.findAll().stream()
                .map(UserResponse::toDTO)
                .toList();
    }

    @Override
    public List<User> getUsersByGroupCodes(List<String> groupCodes) {
        if (groupCodes == null || groupCodes.isEmpty()) {
            return Collections.emptyList();
        }
        return userRepository.findAllByGroupCodes(groupCodes);
    }

    @Override
    public Map<String, List<User>> getUsersGroupedByGroupCodes(List<String> groupCodes) {
        if (groupCodes == null || groupCodes.isEmpty()) {
            return Collections.emptyMap();
        }
        Map<String, List<User>> result = new LinkedHashMap<>();
        for (String grCode : groupCodes) {
            result.put(grCode, userRepository.findAllByGroupCode(grCode));
        }
        return result;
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
        User user = userRepository.findById(id).orElse(null);
        //.orElseThrow(() -> AuthException.of("User not found with id: " + id));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByUsername(String username) {
        log.info("Getting user by username: {}", username);
        User user = userRepository.findByUsername(username).orElse(null);
        //.orElseThrow(() -> AuthException.of("User not found with username: " + username));
        return UserDetails.toDTO(user);
    }

    @Transactional(readOnly = true)
    @Override
    public UserDetails getUserDetailsByEmail(String email) {
        log.info("Getting user by email: {}", email);
        User user = userRepository.findByEmail(email).orElse(null);
        //.orElseThrow(() -> AuthException.of("User not found with email: " + email));
        return UserDetails.toDTO(user);
    }

    @Transactional
    @Override
    public User create(UserCreateForm form) {
        log.info("Creating user with username: {}", form.getUsername());

        // Check if username already exists
        if (existsByUsername(form.getUsername())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.account_already_exists"));
        }

        if (existsByEmail(form.getEmail())) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.email_already_exists"));
        }

        try {
            User user = UserCreateForm.toEntity(form);
            // Encode password
            user.setPassword(passwordEncoder.encode(form.getPassword()));
            user.setPasswordExpiresAt(LocalDateTime.now().plusMonths(3));
            user.setMustChangePassword(Boolean.TRUE);
            return userRepository.save(user);
        } catch (Exception e) {
            log.error("Failed to createAndReturnDTO user [{}] : {}", form.getUsername(), e.getMessage(), e);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_creation_failed", e.getMessage()));
        }
    }

    @Override
    public User update(UUID id, UserUpdateForm form) {
        try {
            log.info("Updating user with id: {}", id);
            User user = userRepository.findById(id)
                    .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.user_not_found_by_id", id)));

            user.setFullName(form.getFullName());
            user.setPhone(form.getPhone());
            user.setAvatarUrl(form.getAvatarUrl());

            ActiveStatus activeStatus = ActiveStatus.fromId(form.getStatus());
            if (activeStatus == null) {
                throw AuthException.of(messages.get("com.thworld.auth_service/error.user_status_invalid", form.getStatus()));
            }
            user.setStatus(activeStatus);

            return userRepository.save(user);
        } catch (Exception e) {
            log.error("Failed to updateAndReturnDTO user [{}] : {}", id, e.getMessage(), e);
            throw AuthException.of(messages.get("com.thworld.auth_service/error.user_update_failed", e.getMessage()));
        }
    }

    @Transactional
    @Override
    public UserResponse createAndReturnDTO(UserCreateForm form) {
        try {
            return UserResponse.toDTO(create(form));
        } catch (Exception e) {
            throw AuthException.of(e.getMessage());
        }
    }

    @Transactional
    @Override
    public UserResponse updateAndReturnDTO(UUID id, UserUpdateForm form) {
        try {
            return UserResponse.toDTO(update(id, form));
        } catch (Exception e) {
            throw AuthException.of(e.getMessage());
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
    public User save(User user) {
        if (user == null) {
            throw AuthException.of(messages.get("com.thworld.auth_service/error.failed_to_save_user_null"));
        }

        return userRepository.save(user);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Soft-deleting user {} and cleaning up mappings & sessions", id);
        userGroupMappingRepository.deleteByUserId(id);
        userSessionRepository.deleteByUserId(id);
        super.delete(id);
    }

    @Transactional
    @Override
    public String regeneratePassword(UUID userId) {
        log.info("Regenerating password for user: {}", userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> AuthException.of(messages.get("com.thworld.auth_service/error.user_not_found_by_id", userId)));

        String rawPassword = com.thworld.auth_service.util.RandomUtils.generateSecurePassword();
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setPasswordExpiresAt(LocalDateTime.now().plusMonths(3));
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        return rawPassword;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @Override
    public void recordFailedLoginAttempt(UUID userId, LocalDateTime now, LocalDateTime resetThreshold, int maxAttempts, LocalDateTime lockUntil) {
        userRepository.recordFailedLoginAttempt(userId, now, resetThreshold, maxAttempts, lockUntil);
    }

    private Specification<User> buildSpecification(UserFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getUsername(), val -> containsIgnoreCase(cb, root.get("username"), val));
            addIfHasText(where, f.getEmail(), val -> containsIgnoreCase(cb, root.get("email"), val));
            addIfNonNull(where, ActiveStatus.fromId(f.getStatus()), val -> cb.equal(root.get("status"), val));
        });
    }

    @Override
    protected UserRepository getRepository() {
        return userRepository;
    }

    @Override
    protected Class<User> getEntityClass() {
        return User.class;
    }
}
