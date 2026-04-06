package com.thworld.common_service.repository;

import com.thworld.common_service.entity.RoleWfFuncPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RoleWfFuncPermissionRepository extends JpaRepository<RoleWfFuncPermission, RoleWfFuncPermission.RoleWfFuncPermissionId> {

}
