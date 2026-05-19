package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LocationRepository extends JpaRepository<Location, UUID>, JpaSpecificationExecutor<Location> {

    List<Location> findByParentId(UUID parentId);

    List<Location> findByLevel(LocationLevel level);

    boolean existsByNameNormalizedAndLevel(String name, LocationLevel level);

    boolean existsByNameNormalizedAndLevelAndParentId(String nameNormalized, LocationLevel level, UUID parentId);
}
