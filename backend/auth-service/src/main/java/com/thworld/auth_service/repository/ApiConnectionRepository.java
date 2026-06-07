package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ApiConnectionRepository extends JpaRepository<ApiConnection, UUID>, JpaSpecificationExecutor<ApiConnection> {

    Optional<ApiConnection> findByEndpoint(String endpoint);
    List<ApiConnection> findAllByActiveStatus(ActiveStatus activeStatus);
    List<ApiConnection> findAllByServiceAndActiveStatus(String service, ActiveStatus activeStatus);
}
