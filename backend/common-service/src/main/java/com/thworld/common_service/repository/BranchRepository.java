package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BranchRepository extends JpaRepository<Branch, UUID>, JpaSpecificationExecutor<Branch> {

    Optional<Branch> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByIdNotAndCode(UUID id, String code);

    List<Branch> findByNameLike(String name);

    List<Branch> findByLocationId(UUID locationId);

    List<Branch> findByStatus(ActiveStatus status);
}
