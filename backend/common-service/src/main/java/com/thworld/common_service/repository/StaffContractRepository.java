package com.thworld.common_service.repository;

import com.thworld.common_service.entity.StaffContract;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StaffContractRepository extends JpaRepository<StaffContract, UUID>, JpaSpecificationExecutor<StaffContract> {

    List<StaffContract> findByStaffId(UUID staffId);

    boolean existsByStaffIdAndContractNumber(UUID staffId, String contractNumber);

    boolean existsByContractNumber(String contractNumber);
}
