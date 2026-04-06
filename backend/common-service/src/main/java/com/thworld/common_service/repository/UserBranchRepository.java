package com.thworld.common_service.repository;

import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserBranchRepository extends JpaRepository<UserBranch, UUID>, JpaSpecificationExecutor<UserBranch> {

    Optional<UserBranch> findByCode(String code);

    List<UserBranch> findByLocationId(UUID locationId);

    List<UserBranch> findByStatus(ActiveStatus status);

}
