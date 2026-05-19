package com.thworld.common_service.repository;

import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.enumerate.ActiveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SkillRepository extends JpaRepository<Skill, UUID>, JpaSpecificationExecutor<Skill> {

    Optional<Skill> findByIdAndStatus(UUID id, ActiveStatus status);

    Optional<Skill> findByCode(String code);

    Optional<Skill> findByCodeAndStatus(String code, ActiveStatus activeStatus);

    boolean existsByCode(String code);

    List<Skill> findByStatus(ActiveStatus status);

    List<Skill> findAllByIdInAndStatus(List<UUID> ids, ActiveStatus status);

    List<Skill> findAllByCodeInAndStatus(Collection<String> codes, ActiveStatus status);
}
