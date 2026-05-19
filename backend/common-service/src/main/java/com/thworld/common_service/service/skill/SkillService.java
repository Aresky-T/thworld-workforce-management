package com.thworld.common_service.service.skill;

import com.thworld.common_service.dto.skill.SkillCreateForm;
import com.thworld.common_service.dto.skill.SkillFilter;
import com.thworld.common_service.dto.skill.SkillUpdateForm;
import com.thworld.common_service.dto.skill.SkillDetails;
import com.thworld.common_service.dto.skill.SkillResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface SkillService {

    Page<SkillResponse> getAll(Pageable pageable, SkillFilter filter);

    SkillDetails getById(UUID id);

    SkillDetails getByCode(String code);

    SkillResponse create(SkillCreateForm form);

    List<SkillResponse> createBatch(List<SkillCreateForm> dataList);

    SkillResponse update(UUID id, SkillUpdateForm form);

    void delete(UUID id);
}
