package com.thworld.common_service.service.staffskill;

import com.thworld.common_service.dto.staffskill.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface StaffSkillService {

    Page<StaffSkillResponse> getAll(Pageable pageable, StaffSkillFilter filter);

    StaffSkillDetails getById(UUID id);

    StaffSkillResponse create(StaffSkillCreateForm form);

    StaffSkillResponse update(UUID id, StaffSkillUpdateForm form);

    void delete(UUID id);

    void addMultipleSkills(StaffSkillBatchRequest batchRequest);
}
