package com.thworld.common_service.repository;

import com.thworld.common_service.entity.ApiConnection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ApiConnectionRepository extends JpaRepository<ApiConnection, UUID>, JpaSpecificationExecutor<ApiConnection> {

    Optional<ApiConnection> findByEndpoint(String endpoint);

}
