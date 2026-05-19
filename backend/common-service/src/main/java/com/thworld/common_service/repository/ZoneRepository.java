package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Zone;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ZoneRepository extends JpaRepository<Zone, UUID>, JpaSpecificationExecutor<Zone> {

    Optional<Zone> findByCode(String code);

    boolean existsByCode(String code);

    List<Zone> findByBranchId(UUID branchId);

    List<Zone> findByParentId(UUID parentId);

    List<Zone> findByStatus(ActiveStatus status);
}
