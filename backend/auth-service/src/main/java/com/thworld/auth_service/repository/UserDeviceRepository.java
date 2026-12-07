package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.UserDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserDeviceRepository extends JpaRepository<UserDevice, UUID> {
    Optional<UserDevice> findByUserIdAndDeviceId(UUID userId, String deviceId);

    Optional<UserDevice> findByIdAndUserId(UUID id, UUID userId);

    List<UserDevice> findAllByUserIdOrderByLastActiveAtDesc(UUID userId);

    boolean existsByUserIdAndDeviceId(UUID userId, String deviceId);
}
