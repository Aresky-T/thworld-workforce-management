package com.thworld.common_service.service.skill;

import com.thworld.common_service.dto.skill.SkillCreateForm;
import com.thworld.common_service.dto.skill.SkillFilter;
import com.thworld.common_service.dto.skill.SkillUpdateForm;
import com.thworld.common_service.dto.skill.SkillDetails;
import com.thworld.common_service.dto.skill.SkillResponse;
import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.SkillRepository;
import com.thworld.common_service.utils.JpaSpecUtils;
import com.thworld.common_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class SkillServiceImp implements SkillService {

    private final SkillRepository skillRepository;
    private final Messages messages;

    private static final Set<String> ALLOWED_SKILL_SORT_FIELDS = Set.of(
            "id", "code", "name", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<SkillResponse> getAll(Pageable pageable, SkillFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_SKILL_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting skills with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<Skill> spec = buildSpecification(filter);
        Page<Skill> pageResult = skillRepository.findAll(spec, safePageable);
        return pageResult.map(SkillResponse::toDTO);
    }

    private Specification<Skill> buildSpecification(SkillFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfHasText(where, f.getStatus(), val -> {
                ActiveStatus status = ActiveStatus.fromId(val);
                if (status == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.skill_status_not_found", val));
                }
                return cb.equal(root.get("status"), status);
            });
        });
    }

    @Override
    public SkillDetails getById(UUID id) {
        log.info("Getting skill by id: {}", id);
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.skill_not_found", id)));
        return SkillDetails.toDTO(skill);
    }

    @Override
    public SkillDetails getByCode(String code) {
        log.info("Getting skill by code: {}", code);
        Skill skill = skillRepository.findByCode(code)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.skill_not_found_by_code", code)));
        return SkillDetails.toDTO(skill);
    }

    @Override
    public SkillResponse create(SkillCreateForm form) {
        log.info("Creating skill with code: {}", form.getCode());
        if (skillRepository.existsByCode(form.getCode())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.skill_code_already_exists", form.getCode()));
        }
        Skill skill = SkillCreateForm.toEntity(form);
        Skill saved = skillRepository.save(skill);
        return SkillResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public List<SkillResponse> createBatch(List<SkillCreateForm> dataList) {
        List<Skill> skills = dataList.stream()
                .map(SkillCreateForm::toEntity)
                .toList();

        for (Skill skill : skills) {
            if (skillRepository.existsByCode(skill.getCode())) {
                throw new CommonException(messages.get("com.thworld.common_service/error.skill_code_already_exists", skill.getCode()));
            }
        }

        return skillRepository.saveAll(skills).stream()
                .map(SkillResponse::toDTO)
                .toList();
    }

    @Override
    public SkillResponse update(UUID id, SkillUpdateForm form) {
        log.info("Updating skill with id: {}", id);
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.skill_not_found", id)));


        if (form.getStatus() != null) {
            ActiveStatus status = ActiveStatus.fromId(form.getStatus());
            if (status == null) {
                throw new CommonException(messages.get("com.thworld.common_service/error.skill_status_not_found", form.getStatus()));
            }
            skill.setStatus(status);
        }

        skill.setName(form.getName());
        skill.setDescription(form.getDescription());
        Skill saved = skillRepository.save(skill);
        return SkillResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting skill with id: {}", id);
        if (!skillRepository.existsById(id)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.skill_not_found", id));
        }
        skillRepository.deleteById(id);
    }
}
