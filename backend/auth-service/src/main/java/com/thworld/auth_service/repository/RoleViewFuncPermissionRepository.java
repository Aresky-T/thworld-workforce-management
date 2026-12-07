package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.RoleViewFuncPermission;
import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RoleViewFuncPermissionRepository extends JpaRepository<RoleViewFuncPermission, RoleViewFuncPermission.RoleViewFuncPermissionId> {

    @Query("""
        SELECT DISTINCT vf.code FROM RoleViewFuncPermission rvfp
        JOIN rvfp.viewFunction vf JOIN rvfp.group gr
        WHERE gr.id IN :groupIds
        AND vf.status = :status
    """)
    List<String> findGroupCodesByGroupIdsAndStatus(
            @Param("groupIds") List<UUID> groupIds,
            @Param("status") ViewFunctionStatus status
    );

    @Query("""
        SELECT DISTINCT vf FROM RoleViewFuncPermission rvfp
        JOIN rvfp.viewFunction vf JOIN rvfp.group gr
        WHERE gr.id IN :groupIds
        AND vf.status = :status
    """)
    List<ViewFunction> findAllViewFunctionsByGroupIdsAndStatus(
            @Param("groupIds") List<UUID> groupIds,
            @Param("status") ViewFunctionStatus status
    );

    boolean existsByViewFunction_Id(UUID viewFunctionId);
}
