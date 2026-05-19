package com.thworld.common_service.service.position;

import com.thworld.common_service.dto.position.*;
import com.thworld.common_service.entity.Position;
import com.thworld.common_service.entity.PositionSkill;
import com.thworld.common_service.entity.Skill;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.PositionRepository;
import com.thworld.common_service.repository.PositionSkillRepository;
import com.thworld.common_service.repository.SkillRepository;
import com.thworld.common_service.repository.StaffRepository;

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
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PositionServiceImp implements PositionService {

    private final PositionRepository positionRepository;
    private final SkillRepository skillRepository;
    private final PositionSkillRepository positionSkillRepository;
    private final StaffRepository staffRepository;

    @Override
    public Page<PositionResponse> getAll(Pageable pageable, PositionFilter filter) {
        log.info("Getting positions with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Position> spec = buildSpecification(filter);
        Page<Position> pageResult = positionRepository.findAll(spec, pageable);
        return pageResult.map(PositionResponse::toDTO);
    }

    @Override
    public PositionDetails getById(UUID id) {
        log.info("Getting position by id: {}", id);
        Position position = positionRepository.findById(id)
                .orElseThrow(() -> new CommonException("Position not found with id: " + id));
        return PositionDetails.toDTO(position);
    }

    @Override
    public PositionDetails getByCode(String code) {
        log.info("Getting position by code: {}", code);
        Position position = positionRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Position not found with code: " + code));
        return PositionDetails.toDTO(position);
    }

    @Override
    public PositionResponse create(PositionCreateForm form) {
        log.info("Creating position with code: {}", form.getCode());
        if (positionRepository.existsByCode(form.getCode())) {
            throw new CommonException("Position with code " + form.getCode() + " already exists");
        }

        Position position = PositionCreateForm.toEntity(form);

        if (!form.getSkills().isEmpty()) {
            var skillMandatoryMap = form.getSkills().stream()
                    .filter(s -> s.getCode() != null)
                    .collect(Collectors.toMap(
                            PositionCreateForm.SkillForm::getCode,
                            s -> Optional.ofNullable(s.getMandatory()).orElse(false)
                    ));

            List<Skill> dbSkills = skillMandatoryMap.keySet()
                    .stream()
                    .map(skillCode -> skillRepository
                            .findByCodeAndStatus(skillCode, ActiveStatus.ACTIVE)
                            .orElseThrow(() -> new CommonException("Skill not found with code: " + skillCode)))
                    .toList();

            if (!dbSkills.isEmpty()) {
                List<PositionSkill> positionSkills = new ArrayList<>();
                for (Skill skill : dbSkills) {
                    boolean mandatory = skillMandatoryMap.get(skill.getCode());
                    PositionSkill positionSkill = buildPositionSkill(position, skill, mandatory);
                    positionSkills.add(positionSkill);
                }
                position.setPositionSkills(positionSkills);
            }
        }

        Position saved = positionRepository.save(position);
        return PositionResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public PositionResponse update(UUID id, PositionUpdateForm form) {
        log.info("Updating position with id: {}", id);
        Position position = positionRepository.findById(id)
                .orElseThrow(() -> new CommonException("Position not found with id: " + id));
        // Update position meta info
        position.setName(form.getName());
        position.setDescription(form.getDescription());

        // Update position skill list
        if (form.getSkills().isEmpty()) {
            position.getPositionSkills().clear();
        } else {
            var skillMandatoryMap = form.getSkills().stream()
                    .filter(s -> s.getCode() != null)
                    .collect(Collectors.toMap(
                            PositionUpdateForm.SkillForm::getCode,
                            s -> Optional.ofNullable(s.getMandatory()).orElse(false)
                    ));

            List<Skill> skills = skillMandatoryMap.keySet()
                    .stream()
                    .map(skillCode -> skillRepository
                    .findByCodeAndStatus(skillCode, ActiveStatus.ACTIVE)
                            .orElseThrow(() -> new CommonException("Skill not found with code: " + skillCode)))
                    .toList();
            if (!skills.isEmpty()) {
                var positionSkillMap = position.getPositionSkills().stream()
                        .collect(Collectors.toMap(positionSkill -> positionSkill.getSkill().getId(), positionSkill -> positionSkill));

                List<PositionSkill> toSavePositionSkills = new ArrayList<>();

                for (Skill skill : skills) {
                    if (!positionSkillMap.containsKey(skill.getId())) {
                        boolean mandatory = skillMandatoryMap.containsKey(skill.getCode());
                        PositionSkill positionSkill = buildPositionSkill(position, skill, mandatory);
                        toSavePositionSkills.add(positionSkill);
                    } else {
                        PositionSkill positionSkill = positionSkillMap.get(skill.getId());
                        positionSkill.setMandatory(skillMandatoryMap.get(skill.getCode()));
                        toSavePositionSkills.add(positionSkill);
                        positionSkillMap.remove(skill.getId());
                    }
                }

                if (!positionSkillMap.isEmpty()) {
                    position.getPositionSkills().removeIf(ps -> positionSkillMap.containsKey(ps.getSkill().getId()));
                }

                if (!toSavePositionSkills.isEmpty()) {
                    position.getPositionSkills().addAll(toSavePositionSkills);
                }
            }
        }

        Position saved = positionRepository.save(position);
        return PositionResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting position with id: {}", id);
        if (!positionRepository.existsById(id)) {
            throw new CommonException("Position not found with id: " + id);
        }
        positionRepository.deleteById(id);
    }

    @Override
    public void deleteByCode(String code) {
        log.info("Deleting positino with code: {}", code);
        Position position = positionRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Position not found with code: " + code));
        positionRepository.delete(position);
    }

    @Override
    public PositionDetails addSingleSkill(SingleSkillAddingForm form) {
        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException("Position not found with code: " + form.getPositionCode()));

        Skill skill = skillRepository.findByCode(form.getSkillCode())
                .orElseThrow(() -> new CommonException("Skill not found with code: " + form.getSkillCode()));

        PositionSkill.PositionSkillPK positionSkillId = PositionSkill.PositionSkillPK.builder()
                .skillId(skill.getId())
                .positionId(position.getId())
                .build();

        if (positionSkillRepository.existsById(positionSkillId)) {
            throw new CommonException("Mapping already exists");
        }

        boolean mandatory = Optional.ofNullable(form.getMandatory()).orElse(false);
        PositionSkill positionSkill = PositionSkill.builder()
                .id(positionSkillId)
                .skill(skill)
                .position(position)
                .mandatory(mandatory)
                .build();
        positionSkillRepository.save(positionSkill);
        return PositionDetails.toDTO(position);
    }

    @Override
    public PositionDetails addMultipleSkills(MultipleSkillAddingForm form) {
        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException("Position not found with code: " + form.getPositionCode()));

        List<PositionSkill> positionSkills = new ArrayList<>();
        for (var skillReq : form.getSkills()) {
            Skill skill = skillRepository.findByCode(skillReq.getSkillCode())
                    .orElseThrow(() -> new CommonException("Skill not found with code: " + skillReq.getSkillCode()));

            PositionSkill.PositionSkillPK positionSkillId = PositionSkill.PositionSkillPK.builder()
                    .skillId(skill.getId())
                    .positionId(position.getId())
                    .build();

            if (positionSkillRepository.existsById(positionSkillId)) {
                log.warn("Cannot assign skill [{}] to position [{}]: mapping already exists", skillReq.getSkillCode(), form.getPositionCode());
                continue;
            }

            boolean mandatory = Optional.ofNullable(skillReq.getMandatory()).orElse(false);
            PositionSkill positionSkill = PositionSkill.builder()
                    .id(positionSkillId)
                    .skill(skill)
                    .position(position)
                    .mandatory(mandatory)
                    .build();

            positionSkills.add(positionSkill);
        }

        positionSkillRepository.saveAll(positionSkills);
        return PositionDetails.toDTO(position);
    }

    @Transactional
    @Override
    public Page<Staff> getAllStaffsByPosition(UUID positionId, Pageable pageable) {
        if (!positionRepository.existsById(positionId)) {
            throw new CommonException("Position not found with id: " + positionId);
        }
        return staffRepository.findAllByPositionId(positionId, pageable);
    }

    @Transactional
    @Override
    public void addSingleStaff(SingleStaffAddingForm form) {
        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException("Position not found with code: " + form.getPositionCode()));

        Staff staff = staffRepository.findByCode(form.getStaffCode()).orElse(null);
        if (staff == null) {
            throw new CommonException("Staff not found with code: " + form.getStaffCode());
        }
        if (staff.getPosition() != null && staff.getPosition().getId().equals(position.getId())) {
            log.warn("Cannot assign position [{}] to staff [{}]: mapping already exists", form.getStaffCode(), form.getPositionCode());
            return;
        }

        staff.setPosition(position);
        staffRepository.save(staff);
        log.info("Added staff [{}] successfully for position [{}]", form.getStaffCode(), form.getPositionCode());
    }

    @Override
    public void addMultipleStaffs(MultipleStaffAddingForm form) {
        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException("Position not found with code: " + form.getPositionCode()));

        List<Staff> staffs = new ArrayList<>();
        for (String staffCode : form.getStaffCodes()) {
            Staff staff = staffRepository.findByCode(staffCode).orElse(null);
            if (staff == null) {
                log.warn("Staff not found with code: {}", staffCode);
                continue;
            }
            if (staff.getPosition() != null && staff.getPosition().getId().equals(position.getId())) {
                log.warn("Cannot assign position [{}] to staff [{}]: mapping already exists", staffCode, form.getPositionCode());
                continue;
            }
            staff.setPosition(position);
            staffs.add(staff);
        }
        staffRepository.saveAll(staffs);
    }

    private Specification<Position> buildSpecification(PositionFilter filter) {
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

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    private PositionSkill buildPositionSkill(Position position, Skill skill, boolean mandatory) {
        PositionSkill.PositionSkillPK id = PositionSkill.PositionSkillPK.builder()
                .skillId(skill.getId())
                .positionId(position.getId())
                .build();
                
        return PositionSkill.builder()
                .id(id)
                .skill(skill)
                .position(position)
                .mandatory(mandatory)
                .build();
    }
}
