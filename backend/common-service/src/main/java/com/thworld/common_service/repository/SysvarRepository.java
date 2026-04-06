package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Sysvar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SysvarRepository extends JpaRepository<Sysvar, UUID>, JpaSpecificationExecutor<Sysvar> {

    Optional<Sysvar> findByVarName(String varName);

}
