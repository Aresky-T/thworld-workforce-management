package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ViewFunctionRepository extends JpaRepository<ViewFunction, UUID>, JpaSpecificationExecutor<ViewFunction> {

    Optional<ViewFunction> findByCode(String code);

    List<ViewFunction> findByStatus(ActiveStatus status);

}
