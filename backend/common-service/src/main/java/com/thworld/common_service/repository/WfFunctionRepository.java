package com.thworld.common_service.repository;

import com.thworld.common_service.entity.WfFunction;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WfFunctionRepository extends JpaRepository<WfFunction, UUID>, JpaSpecificationExecutor<WfFunction> {

    Optional<WfFunction> findByCode(String code);

    List<WfFunction> findByStatus(ActiveStatus status);

}
