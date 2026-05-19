package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Position;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PositionRepository extends JpaRepository<Position, UUID>, JpaSpecificationExecutor<Position> {

    Optional<Position> findByCode(String code);

    boolean existsByCode(String code);

    void deleteByCode(String code);
}
