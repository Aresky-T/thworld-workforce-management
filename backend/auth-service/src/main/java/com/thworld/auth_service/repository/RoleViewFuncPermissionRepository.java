package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.RoleViewFuncPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RoleViewFuncPermissionRepository extends JpaRepository<RoleViewFuncPermission, RoleViewFuncPermission.RoleViewFuncPermissionId> {

}
