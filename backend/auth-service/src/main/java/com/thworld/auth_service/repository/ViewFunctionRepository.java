package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ViewFunctionRepository extends JpaRepository<ViewFunction, UUID>, JpaSpecificationExecutor<ViewFunction> {

    Optional<ViewFunction> findByCode(String code);

    List<ViewFunction> findByStatus(ViewFunctionStatus status);

    boolean existsByCode(String code);

    List<ViewFunction> findByPortal_IdAndStatusOrderBySortOrder(UUID portalId, ViewFunctionStatus status);

    List<ViewFunction> findByPortal_IdAndParentIsNullAndStatusOrderBySortOrder(UUID portalId, ViewFunctionStatus status);

    List<ViewFunction> findAllByStatus(ViewFunctionStatus status);

    List<ViewFunction> findAllByStatusIn(Collection<ViewFunctionStatus> statuses);
}

