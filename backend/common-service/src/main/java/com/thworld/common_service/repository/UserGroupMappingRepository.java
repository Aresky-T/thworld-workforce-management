package com.thworld.common_service.repository;

import com.thworld.common_service.entity.UserGroupMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserGroupMappingRepository extends JpaRepository<UserGroupMapping, UserGroupMapping.UserGroupMappingId> {

    List<UserGroupMapping> findByUserId(UUID userId);

    List<UserGroupMapping> findByGroupId(UUID groupId);

    void deleteByUserId(UUID userId);

    void deleteByGroupId(UUID groupId);

}
