package com.thworld.common_service.service.staffskill;

import com.thworld.common_service.dto.staffskill.*;
import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.entity.StaffSkill;
import com.thworld.common_service.enumerate.Proficiency;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.SkillRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.repository.StaffSkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StaffSkillServiceImp implements StaffSkillService {

    private final StaffRepository staffRepository;
    private final SkillRepository skillRepository;
    private final StaffSkillRepository staffSkillRepository;

    @Override
    public Page<StaffSkillResponse> getAll(Pageable pageable, StaffSkillFilter filter) {
        log.info("Getting staff skills with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<StaffSkill> spec = buildSpecification(filter);
        Page<StaffSkill> pageResult = staffSkillRepository.findAll(spec, pageable);
        return pageResult.map(StaffSkillResponse::toDTO);
    }

    private Specification<StaffSkill> buildSpecification(StaffSkillFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getStaffId())) {
                predicates.add(criteriaBuilder.equal(root.get("staff").get("id"), UUID.fromString(filter.getStaffId())));
            }

            if (StringUtils.hasText(filter.getSkillId())) {
                predicates.add(criteriaBuilder.equal(root.get("skill").get("id"), UUID.fromString(filter.getSkillId())));
            }

            if (StringUtils.hasText(filter.getProficiency())) {
                var proficiency = Proficiency.fromId(filter.getProficiency());
                if (proficiency == null) {
                    throw new CommonException("Proficiency not found with id: " + filter.getProficiency());
                }
                predicates.add(criteriaBuilder.equal(root.get("proficiency"), proficiency));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public StaffSkillDetails getById(UUID id) {
        log.info("Getting staff skill by id: {}", id);
        StaffSkill staffSkill = staffSkillRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff skill not found with id: " + id));
        return StaffSkillDetails.toDTO(staffSkill);
    }

    @Override
    public StaffSkillResponse create(StaffSkillCreateForm form) {
        log.info("Creating staff skill for staff: {} and skill: {}", form.getStaffId(), form.getSkillId());
        UUID staffId = UUID.fromString(form.getStaffId());
        UUID skillId = UUID.fromString(form.getSkillId());

        if (!staffRepository.existsById(staffId)) {
            throw new CommonException("Staff skill not found with id: " + staffId);
        }

        if (!skillRepository.existsById(skillId)) {
            throw new CommonException("Skill not found with id: " + skillId);
        }

        if (staffSkillRepository.existsByStaffIdAndSkillId(staffId, skillId)) {
            throw new CommonException("This skill is already assigned to the staff");
        }
        StaffSkill staffSkill = StaffSkillCreateForm.toEntity(form);
        StaffSkill saved = staffSkillRepository.save(staffSkill);
        return StaffSkillResponse.toDTO(saved);
    }

    @Override
    public StaffSkillResponse update(UUID id, StaffSkillUpdateForm form) {
        log.info("Updating staff skill with id: {}", id);
        StaffSkill staffSkill = staffSkillRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff skill not found with id: " + id));
        staffSkill.setProficiency(Proficiency.fromId(form.getProficiency()));
        StaffSkill saved = staffSkillRepository.save(staffSkill);
        return StaffSkillResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting staff skill with id: {}", id);
        if (!staffSkillRepository.existsById(id)) {
            throw new CommonException("Staff skill not found with id: " + id);
        }
        staffSkillRepository.deleteById(id);
    }

    @Override
    public void addMultipleSkills(StaffSkillBatchRequest batchRequest) {
        String staffCode = batchRequest.getStaffCode();
        Staff staff = staffRepository.findByCode(staffCode)
                .orElseThrow(() -> new CommonException("Staff not found by code: " + staffCode));

        List<StaffSkill> staffSkills = new ArrayList<>();
        for (String skillCode : batchRequest.getSkillCodes()) {
            Skill skill = skillRepository.findByCode(skillCode).orElse(null);
            if (skill == null) {
                log.warn("Skill not found with code: {}", skillCode);
                continue;
            }

            if (staffSkillRepository.existsByStaffIdAndSkillId(staff.getId(), skill.getId())) {
                log.warn("Cannot assign skill [{}] to staff [{}]: mapping already exists", staff.getCode(), skillCode);
                continue;
            }

            StaffSkill staffSkill = StaffSkill.builder()
                    .staff(staff)
                    .skill(skill)
                    .proficiency(Proficiency.BASIC)
                    .build();
            staffSkills.add(staffSkill);
        }

        staffSkillRepository.saveAll(staffSkills);
    }
}
