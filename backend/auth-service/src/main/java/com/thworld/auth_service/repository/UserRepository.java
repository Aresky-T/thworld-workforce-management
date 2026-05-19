package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    List<User> findByStatus(ActiveStatus status);

    boolean existsByUsername(@NotNull(message = "Required username") String username);

    boolean existsByEmail(@NotNull(message = "Required email") String email);

    List<User> findAllByIdIn(Collection<UUID> ids);
}
