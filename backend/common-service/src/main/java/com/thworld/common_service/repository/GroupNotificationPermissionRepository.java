package com.thworld.common_service.repository;

import com.thworld.common_service.entity.GroupNotificationPermission;
import com.thworld.common_service.entity.NotificationTemplate;
import com.thworld.common_service.enumerate.NotificationPermissionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GroupNotificationPermissionRepository extends JpaRepository<GroupNotificationPermission, UUID> {

    List<GroupNotificationPermission> findByTemplate(NotificationTemplate template);

    List<GroupNotificationPermission> findByGroupCode(String groupCode);

    List<GroupNotificationPermission> findByGroupCodeAndPermissionType(String groupCode, NotificationPermissionType permissionType);

    boolean existsByGroupCodeAndTemplate_CodeAndPermissionType(String groupCode, String templateCode, NotificationPermissionType permissionType);

    List<GroupNotificationPermission> findByTemplate_Code(String templateCode);

    void deleteByGroupCode(String groupCode);
}


