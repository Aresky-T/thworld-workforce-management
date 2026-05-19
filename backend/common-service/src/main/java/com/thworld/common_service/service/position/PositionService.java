package com.thworld.common_service.service.position;

import com.thworld.common_service.dto.position.*;
import com.thworld.common_service.entity.Staff;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface PositionService {

    Page<PositionResponse> getAll(Pageable pageable, PositionFilter filter);

    PositionDetails getById(UUID id);

    PositionDetails getByCode(String code);

    PositionResponse create(PositionCreateForm form);

    PositionResponse update(UUID id, PositionUpdateForm form);

    void delete(UUID id);

    void deleteByCode(String code);

    PositionDetails addSingleSkill(SingleSkillAddingForm form);

    PositionDetails addMultipleSkills(MultipleSkillAddingForm form);

    Page<Staff> getAllStaffsByPosition(UUID positionId, Pageable pageable);

    void addSingleStaff(SingleStaffAddingForm form);

    void addMultipleStaffs(MultipleStaffAddingForm form);
}
