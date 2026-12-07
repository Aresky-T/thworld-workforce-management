package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.Portal;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PortalRepository extends JpaRepository<Portal, UUID>, JpaSpecificationExecutor<Portal> {
    Optional<Portal> findByCode(String code);
    boolean existsByCode(String code);
    List<Portal> findByStatusOrderBySortOrder(ActiveStatus status);
}
