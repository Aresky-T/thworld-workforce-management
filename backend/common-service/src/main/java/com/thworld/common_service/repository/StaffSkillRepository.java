package com.thworld.common_service.repository;

import com.thworld.common_service.entity.StaffSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StaffSkillRepository extends JpaRepository<StaffSkill, UUID>, JpaSpecificationExecutor<StaffSkill> {

    List<StaffSkill> findByStaffId(UUID staffId);

    List<StaffSkill> findBySkillId(UUID skillId);

    boolean existsByStaffIdAndSkillId(UUID staffId, UUID skillId);
}
