package com.thworld.auth_service.repository;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GroupRepository extends JpaRepository<Group, UUID>, JpaSpecificationExecutor<Group> {

    List<Group> findByStatus(ActiveStatus status);

    @Query("""
        select distinct g from UserGroupMapping ugm
                join ugm.group g join ugm.user u
                where u.deletedAt is null and u.username = :username
        """)
    List<Group> findAllByUsername(@Param("username") String username);

    Optional<Group> findByCode(String code);

}
