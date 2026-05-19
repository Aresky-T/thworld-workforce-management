package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ShiftRepository extends JpaRepository<Shift, UUID>, JpaSpecificationExecutor<Shift> {

    Optional<Shift> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByCodeAndBranchId(String code, UUID branchId);

    List<Shift> findByBranchId(UUID branchId);

    List<Shift> findByStatus(ActiveStatus status);
}
