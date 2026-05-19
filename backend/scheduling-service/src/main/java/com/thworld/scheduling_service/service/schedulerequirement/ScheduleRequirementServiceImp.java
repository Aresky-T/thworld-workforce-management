package com.thworld.scheduling_service.service.schedulerequirement;

import com.thworld.grpc.entity.v1.Skill;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementCreateForm;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementDetails;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementFilter;
import com.thworld.scheduling_service.dto.schedulerequirement.ScheduleRequirementUpdateForm;
import com.thworld.scheduling_service.entity.ScheduleRequirement;
import com.thworld.scheduling_service.entity.ScheduleSkillRequirement;
import com.thworld.scheduling_service.enumerate.ActiveStatus;
import com.thworld.scheduling_service.enumerate.RequirementType;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ScheduleRequirementRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.utils.DateUtils;
import com.thworld.scheduling_service.utils.GeneralResources;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.function.Function;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScheduleRequirementServiceImp implements ScheduleRequirementService {
    private final ScheduleRequirementRepository scheduleRequirementRepository;
    private final CommonGrpcService commonGrpcService;

    @Override
    public Optional<ScheduleRequirement> findById(UUID uuid) {
        return scheduleRequirementRepository.findById(uuid);
    }

    @Transactional
    @Override
    public List<ScheduleRequirement> findAll() {
        return scheduleRequirementRepository.findAll();
    }

    @Override
    public Page<ScheduleRequirement> findAll(ScheduleRequirementFilter filter, Pageable pageable) {
        log.info("Getting schedule requirement with pagination: page={}, size={}", pageable.getPageNumber(),
                pageable.getPageSize());
        Specification<ScheduleRequirement> specification = buildScheduleRequirementSpecification(filter);
        return scheduleRequirementRepository.findAll(specification, pageable);
    }

    @Override
    public ScheduleRequirementDetails findDetailById(UUID id) {
        return null;
    }

    @Override
    public List<ScheduleRequirement> findAllEffectiveByBranchId(
            UUID branchId, LocalDate weekStart, LocalDate weekEnd, ActiveStatus activeStatus) {
        return scheduleRequirementRepository.findAllEffectiveByBranchId(branchId, weekStart, weekEnd, activeStatus);
    }

    @Transactional
    @Override
    public ScheduleRequirement create(ScheduleRequirementCreateForm request) {
        ScheduleRequirement scheduleRequirement = request.toEntity();

        scheduleRequirement.setSkillRequirements(new ArrayList<>());
        if (scheduleRequirement.getType() == null) {
            throw new SchedulingException("Requirement type not found with id: " + request.getType());
        }

        var branch = commonGrpcService.getBranchByCode(request.getBranchCode());
        if (branch == null) {
            throw new SchedulingException("Branch with code " + request.getBranchCode() + " does not exist.");
        }
        scheduleRequirement.setBranchId(UUID.fromString(branch.getId().getValue()));

        if (scheduleRequirementRepository.existsByBranchIdAndCode(scheduleRequirement.getBranchId(), scheduleRequirement.getCode())) {
            throw new SchedulingException("Schedule requirement code already exists for branch: " + scheduleRequirement.getBranchId());
        }

        if (request.getShiftCode() != null) {
            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException("Shift with code " + request.getShiftCode() + " does not exist.");
            }
            scheduleRequirement.setShiftId(UUID.fromString(shift.getId().getValue()));
        }

        if (request.getZoneCode() != null) {
            var zone = commonGrpcService.getZoneByCode(request.getZoneCode());
            if (zone == null) {
                throw new SchedulingException("Zone with code " + request.getZoneCode() + " does not exist.");
            }
            scheduleRequirement.setZoneId(UUID.fromString(zone.getId().getValue()));
        }

        if (request.getPositionCode() != null) {
            var position = commonGrpcService.getPositionByCode(request.getPositionCode(), true);
            if (position == null) {
                throw new SchedulingException("Position with code " + request.getPositionCode() + " does not exist.");
            }
            scheduleRequirement.setPositionId(UUID.fromString(position.getId().getValue()));
        }

        for (var skillReqDto : request.getSkillRequirements()) {
            String skillCode = skillReqDto.getSkillCode();
            if (!StringUtils.hasText(skillCode)) {
                throw new SchedulingException("Skill requirement code is empty.");
            }
            var skill = commonGrpcService.getSkillByCode(skillCode);
            if (skill == null) {
                throw new SchedulingException("Skill with code " + skillCode + " does not exist.");
            }
            ScheduleSkillRequirement skillRequirement = ScheduleSkillRequirement.builder()
                    .skillId(UUID.fromString(skill.getId().getValue()))
                    //.minStaffCount(skillReqDto.getMinStaffCount())
                    .mandatory(skillReqDto.getMandatory())
                    .build();

            skillRequirement.setRequirement(scheduleRequirement);
            scheduleRequirement.getSkillRequirements().add(skillRequirement);
        }

        validateRequirementBeforeSave(scheduleRequirement);
        return scheduleRequirementRepository.save(scheduleRequirement);
    }

    @Override
    public ScheduleRequirement update(UUID uuid, ScheduleRequirementUpdateForm request) {
        ScheduleRequirement requirement = scheduleRequirementRepository.findById(uuid)
                .orElseThrow(() -> new SchedulingException("Schedule requirement not found with id: " + uuid));

        if (request.getZoneCode() == null) {
            requirement.setZoneId(null);
        } else {
            var zone = commonGrpcService.getZoneByCode(request.getZoneCode());
            if (zone == null) {
                throw new SchedulingException("Zone with code " + request.getZoneCode() + " does not exist.");
            }
            requirement.setZoneId(UUID.fromString(zone.getId().getValue()));
        }

        if (request.getShiftCode() == null) {
            requirement.setShiftId(null);
        } else {
            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException("Shift with code " + request.getShiftCode() + " does not exist.");
            }
            requirement.setShiftId(UUID.fromString(shift.getId().getValue()));
        }

        if (request.getPositionCode() != null) {
            var position = commonGrpcService.getPositionByCode(request.getPositionCode(), true);
            if (position == null) {
                throw new SchedulingException("Position with code " + request.getPositionCode() + " does not exist.");
            }
            requirement.setPositionId(UUID.fromString(position.getId().getValue()));
        }

        ActiveStatus activeStatus = ActiveStatus.fromId(request.getActiveStatus());
        if (activeStatus == null) {
            throw new SchedulingException("Active status not found with id: " + request.getActiveStatus());
        }
        requirement.setActiveStatus(activeStatus);

        RequirementType type = RequirementType.fromId(request.getType());
        if (type == null) {
            throw new SchedulingException("Requirement type not found with id: " + request.getType());
        }
        requirement.setType(type);

        requirement.setName(request.getName());
        requirement.setDayType(request.getDayType());
        requirement.setSpecificDate(request.getSpecificDate());
        requirement.setMinStaffCount(request.getMinStaffCount());
        requirement.setEffectDate(request.getEffectDate());
        requirement.setExpiryDate(request.getExpiryDate());
        requirement.setPriority(request.getPriority());
        requirement.setDescription(request.getDescription());

        // 1. Validate và batch fetch skills qua gRPC 1 lần
        if (request.getSkillRequirements().isEmpty()) {
            requirement.getSkillRequirements().clear();
        } else {
            List<String> reqSkillCodes = request.getSkillRequirements().stream()
                    .map(ScheduleRequirementUpdateForm.SkillRequirementForm::getSkillCode)
                    .toList();

            boolean hasEmptyCode = reqSkillCodes.stream().anyMatch(code -> !StringUtils.hasText(code));
            if (hasEmptyCode) {
                throw new SchedulingException("Skill requirement code is empty.");
            }

            var dbSkillByCodeMap = commonGrpcService.getSkillsByCodes(reqSkillCodes).stream()
                    .collect(Collectors.toMap(Skill::getCode, Function.identity()));

            List<String> notFoundSkillCodes = reqSkillCodes.stream()
                    .filter(code -> !dbSkillByCodeMap.containsKey(code))
                    .toList();
            if (!notFoundSkillCodes.isEmpty()) {
                throw new SchedulingException("Skills not found: " + String.join(", ", notFoundSkillCodes));
            }

            Map<UUID, ScheduleSkillRequirement> dbSkillReqByIdMap = requirement.getSkillRequirements()
                    .stream().collect(Collectors.toMap(ScheduleSkillRequirement::getSkillId, Function.identity()));

            List<ScheduleSkillRequirement> toSaveSkills = new ArrayList<>();
            for (var skillReqDto : request.getSkillRequirements()) {
                String skillCode = skillReqDto.getSkillCode();
                if (!StringUtils.hasText(skillCode)) {
                    throw new SchedulingException("Skill requirement code is empty.");
                }

                var skill = dbSkillByCodeMap.get(skillCode);
                UUID skillId = UUID.fromString(skill.getId().getValue());

                if (dbSkillReqByIdMap.containsKey(skillId)) {
                    ScheduleSkillRequirement existingSkillReq = dbSkillReqByIdMap.get(skillId);
                    //existing.setMinStaffCount(skillReqDto.getMinStaffCount());
                    existingSkillReq.setMandatory(skillReqDto.getMandatory());
                    toSaveSkills.add(existingSkillReq);
                    dbSkillReqByIdMap.remove(skillId);
                } else {
                    toSaveSkills.add(ScheduleSkillRequirement.builder()
                            .skillId(skillId)
                            //.minStaffCount(skillReqDto.getMinStaffCount())
                            .mandatory(skillReqDto.getMandatory())
                            .requirement(requirement)
                            .build());
                }
            }

            if (!dbSkillReqByIdMap.isEmpty()) {
                requirement.getSkillRequirements().removeAll(dbSkillReqByIdMap.values());
            }

            if (!toSaveSkills.isEmpty()) {
                requirement.getSkillRequirements().addAll(toSaveSkills);
            }
        }

        validateRequirementBeforeSave(requirement);
        return scheduleRequirementRepository.save(requirement);
    }

    @Override
    @Transactional
    public void delete(UUID uuid) {
        ScheduleRequirement requirement = scheduleRequirementRepository.findById(uuid)
                .orElseThrow(() -> new SchedulingException("Schedule requirement not found with id: " + uuid));
        scheduleRequirementRepository.delete(requirement);
    }

    private void validateRequirementBeforeSave(ScheduleRequirement requirement) {
        LocalDate effectDate = requirement.getEffectDate();
        LocalDate expiryDate = requirement.getExpiryDate();
        LocalDate specificDate = requirement.getSpecificDate();

        /*
         * if (effectDate.isBefore(LocalDate.now())) {
         * throw new SchedulingException("Effect date cannot be before current date.");
         * }
         */

        if (expiryDate != null && expiryDate.isBefore(effectDate)) {
            throw new SchedulingException("Effect date cannot be before effect date.");
        }

        if (specificDate != null && expiryDate != null
                && DateUtils.isInRange(specificDate, effectDate, expiryDate)) {
            throw new SchedulingException("Specific date must be within a validity date range.");
        }

        // validate requirement type
        switch (requirement.getType()) {
            case BY_POSITION -> {
                if (requirement.getPositionId() == null) {
                    throw new SchedulingException("Position info is required for type BY_POSITION");
                }
            }
            case BY_SKILLS -> {
                if (requirement.getSkillRequirements().isEmpty()) {
                    throw new SchedulingException("Skill requirement is empty for type BY_SKILLS");
                }
            }
        }
    }

    private Specification<ScheduleRequirement> buildScheduleRequirementSpecification(ScheduleRequirementFilter filter) {
        return (root, criteriaQuery, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(filter.getBranchId())) {
                UUID branchId = GeneralResources.convertStringToUUID(filter.getBranchId());
                if (branchId == null) {
                    throw new SchedulingException("Invalid branchId");
                }
                predicates.add(criteriaBuilder.equal(root.get("branchId"), branchId));
            }

            if (StringUtils.hasText(filter.getZoneId())) {
                UUID zoneId = GeneralResources.convertStringToUUID(filter.getZoneId());
                if (zoneId == null) {
                    throw new SchedulingException("Invalid zoneId");
                }
                predicates.add(criteriaBuilder.equal(root.get("zoneId"), zoneId));
            }

            if (StringUtils.hasText(filter.getShiftId())) {
                UUID shiftId = GeneralResources.convertStringToUUID(filter.getShiftId());
                if (shiftId == null) {
                    throw new SchedulingException("Invalid shiftId");
                }
                predicates.add(criteriaBuilder.equal(root.get("shiftId"), shiftId));
            }

            if (filter.getDayType() != null) {
                predicates.add(criteriaBuilder.equal(root.get("dayType"), filter.getDayType()));
            }

            if (filter.getMinStaffCount() != null) {
                predicates.add(
                        criteriaBuilder.greaterThanOrEqualTo(root.get("minStaffCount"), filter.getMinStaffCount()));
            }

            if (filter.getEffectDateFrom() != null && filter.getEffectDateTo() != null) {
                predicates.add(criteriaBuilder.and(
                        criteriaBuilder.greaterThanOrEqualTo(root.get("effectDate"), filter.getEffectDateFrom()),
                        criteriaBuilder.lessThanOrEqualTo(root.get("effectDate"), filter.getEffectDateTo())));
            }

            if (filter.getExpiryDateFrom() != null && filter.getExpiryDateTo() != null) {
                predicates.add(criteriaBuilder.and(
                        criteriaBuilder.greaterThanOrEqualTo(root.get("expiryDate"), filter.getExpiryDateFrom()),
                        criteriaBuilder.lessThanOrEqualTo(root.get("expiryDate"), filter.getExpiryDateTo())));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
