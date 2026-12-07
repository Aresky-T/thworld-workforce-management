package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BranchRepository extends JpaRepository<Branch, UUID>, JpaSpecificationExecutor<Branch> {

    @Override
    @EntityGraph(attributePaths = {"location"})
    Page<Branch> findAll(Specification<Branch> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"location"})
    Optional<Branch> findById(UUID id);

    Optional<Branch> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByIdNotAndCode(UUID id, String code);

    List<Branch> findByNameLike(String name);

    List<Branch> findByLocationId(UUID locationId);

    List<Branch> findByStatus(ActiveStatus status);
}
