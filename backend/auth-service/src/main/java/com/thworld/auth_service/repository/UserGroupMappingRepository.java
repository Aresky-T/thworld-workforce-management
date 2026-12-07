package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.UserGroupMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserGroupMappingRepository extends JpaRepository<UserGroupMapping, UserGroupMapping.UserGroupMappingId> {

    List<UserGroupMapping> findByUserId(UUID userId);

    List<UserGroupMapping> findByGroupId(UUID groupId);

    void deleteByUserId(UUID userId);

    void deleteByGroupId(UUID groupId);

    boolean existsByUserId(UUID userId);

    @Query("""
        select case when count(ugm) > 0 then true else false end
                from UserGroupMapping ugm join ugm.user u join ugm.group g
                where u.deletedAt is null and u.username = :username
                and g.code = :groupCode
        """)
    boolean existsByUsernameAndGroupCode(String username, String groupCode);

}
