package com.thworld.common_service.repository;

import com.thworld.common_service.entity.RoleApiPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RoleApiPermissionRepository extends JpaRepository<RoleApiPermission, RoleApiPermission.RoleApiPermissionId> {

    List<RoleApiPermission> findByGroupId(UUID groupId);

    List<RoleApiPermission> findByApiConnectionId(UUID apiConnectionId);

    void deleteByGroupId(UUID groupId);

    void deleteByApiConnectionId(UUID apiConnectionId);

}
