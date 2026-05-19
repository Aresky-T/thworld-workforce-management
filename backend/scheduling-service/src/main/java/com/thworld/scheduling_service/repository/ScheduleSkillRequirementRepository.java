package com.thworld.scheduling_service.repository;

import com.thworld.scheduling_service.entity.ScheduleSkillRequirement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ScheduleSkillRequirementRepository
        extends JpaRepository<ScheduleSkillRequirement, UUID>,
        JpaSpecificationExecutor<ScheduleSkillRequirement> {
}
