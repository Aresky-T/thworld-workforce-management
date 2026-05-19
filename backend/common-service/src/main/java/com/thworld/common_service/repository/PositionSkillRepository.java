package com.thworld.common_service.repository;

import com.thworld.common_service.entity.PositionSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PositionSkillRepository extends JpaRepository<PositionSkill, PositionSkill.PositionSkillPK> {
}
