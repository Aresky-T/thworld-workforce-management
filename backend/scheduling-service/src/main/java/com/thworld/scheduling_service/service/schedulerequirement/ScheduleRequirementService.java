package com.thworld.scheduling_service.service.schedulerequirement;

import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementCreateForm;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementDetails;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementFilter;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementUpdateForm;
import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.service.ICrudService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ScheduleRequirementService
        extends ICrudService<ScheduleRequirement, UUID, ScheduleRequirementCreateForm, ScheduleRequirementUpdateForm> {
    Page<ScheduleRequirement> findAll(ScheduleRequirementFilter filter, Pageable pageable);
    ScheduleRequirementDetails findDetailById(UUID id);

    List<ScheduleRequirement> findAllEffectiveByBranchId(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ActiveStatus activeStatus);
}
