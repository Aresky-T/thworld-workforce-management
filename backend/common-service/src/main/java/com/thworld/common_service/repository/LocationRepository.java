package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LocationRepository extends JpaRepository<Location, UUID>, JpaSpecificationExecutor<Location> {

    @Override
    @EntityGraph(attributePaths = {"parent"})
    Page<Location> findAll(Specification<Location> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"parent"})
    Optional<Location> findById(UUID id);

    List<Location> findByParentId(UUID parentId);

    List<Location> findByLevel(LocationLevel level);

    boolean existsByNameNormalizedAndLevel(String name, LocationLevel level);

    boolean existsByNameNormalizedAndLevelAndParentId(String nameNormalized, LocationLevel level, UUID parentId);
}
