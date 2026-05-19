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
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SkillServiceImp implements SkillService {

    private final SkillRepository skillRepository;

    @Override
    public Page<SkillResponse> getAll(Pageable pageable, SkillFilter filter) {
        log.info("Getting skills with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Skill> spec = buildSpecification(filter);
        Page<Skill> pageResult = skillRepository.findAll(spec, pageable);
        return pageResult.map(SkillResponse::toDTO);
    }

    private Specification<Skill> buildSpecification(SkillFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getCode())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("code")),
                        "%" + filter.getCode().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")),
                        "%" + filter.getName().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus status = ActiveStatus.fromId(filter.getStatus());
                if (status == null) {
                    throw new CommonException("Skill status not found with id: " + filter.getStatus());
                }
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public SkillDetails getById(UUID id) {
        log.info("Getting skill by id: {}", id);
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new CommonException("Skill not found with id: " + id));
        return SkillDetails.toDTO(skill);
    }

    @Override
    public SkillDetails getByCode(String code) {
        log.info("Getting skill by code: {}", code);
        Skill skill = skillRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Skill not found with code: " + code));
        return SkillDetails.toDTO(skill);
    }

    @Override
    public SkillResponse create(SkillCreateForm form) {
        log.info("Creating skill with code: {}", form.getCode());
        if (skillRepository.existsByCode(form.getCode())) {
            throw new CommonException("Skill with code " + form.getCode() + " already exists");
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
                throw new CommonException("Skill with code " + skill.getCode() + " already exists");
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
                .orElseThrow(() -> new CommonException("Skill not found with id: " + id));


        if (form.getStatus() != null) {
            ActiveStatus status = ActiveStatus.fromId(form.getStatus());
            if (status == null) {
                throw new CommonException("Skill status not found with id: " + form.getStatus());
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
            throw new CommonException("Skill not found with id: " + id);
        }
        skillRepository.deleteById(id);
    }
}
