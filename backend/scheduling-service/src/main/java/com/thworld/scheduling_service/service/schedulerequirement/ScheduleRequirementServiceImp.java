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
import com.thworld.scheduling_service.utils.JpaSpecUtils;
import com.thworld.scheduling_service.utils.Messages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.function.Function;

import static com.thworld.scheduling_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScheduleRequirementServiceImp implements ScheduleRequirementService {
    private final ScheduleRequirementRepository scheduleRequirementRepository;
    private final CommonGrpcService commonGrpcService;
    private final Messages messages;

    private static final Set<String> ALLOWED_REQUIREMENT_SORT_FIELDS = Set.of(
            "id", "code", "name", "type", "dayType", "specificDate",
            "priority", "minStaffCount", "activeStatus", "effectDate", "expiryDate",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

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
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_REQUIREMENT_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting schedule requirement with pagination: page={}, size={}", safePageable.getPageNumber(),
                safePageable.getPageSize());
        Specification<ScheduleRequirement> specification = buildScheduleRequirementSpecification(filter);
        return scheduleRequirementRepository.findAll(specification, safePageable);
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
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requirement_type_not_found", request.getType()));
        }

        var branch = commonGrpcService.getBranchByCode(request.getBranchCode());
        if (branch == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.branch_does_not_exist", request.getBranchCode()));
        }
        scheduleRequirement.setBranchId(UUID.fromString(branch.getId().getValue()));

        if (scheduleRequirementRepository.existsByBranchIdAndCode(scheduleRequirement.getBranchId(), scheduleRequirement.getCode())) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_requirement_code_already_exists", scheduleRequirement.getBranchId()));
        }

        if (request.getShiftCode() != null) {
            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_does_not_exist", request.getShiftCode()));
            }
            scheduleRequirement.setShiftId(UUID.fromString(shift.getId().getValue()));
        }

        if (request.getZoneCode() != null) {
            var zone = commonGrpcService.getZoneByCode(request.getZoneCode());
            if (zone == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.zone_does_not_exist", request.getZoneCode()));
            }
            scheduleRequirement.setZoneId(UUID.fromString(zone.getId().getValue()));
        }

        if (request.getPositionCode() != null) {
            var position = commonGrpcService.getPositionByCode(request.getPositionCode(), true);
            if (position == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.position_does_not_exist", request.getPositionCode()));
            }
            scheduleRequirement.setPositionId(UUID.fromString(position.getId().getValue()));
        }

        for (var skillReqDto : request.getSkillRequirements()) {
            String skillCode = skillReqDto.getSkillCode();
            if (!StringUtils.hasText(skillCode)) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skill_requirement_code_empty"));
            }
            var skill = commonGrpcService.getSkillByCode(skillCode);
            if (skill == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skill_does_not_exist", skillCode));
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
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_requirement_not_found", uuid)));

        if (request.getZoneCode() == null) {
            requirement.setZoneId(null);
        } else {
            var zone = commonGrpcService.getZoneByCode(request.getZoneCode());
            if (zone == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.zone_does_not_exist", request.getZoneCode()));
            }
            requirement.setZoneId(UUID.fromString(zone.getId().getValue()));
        }

        if (request.getShiftCode() == null) {
            requirement.setShiftId(null);
        } else {
            var shift = commonGrpcService.getShiftByCode(request.getShiftCode());
            if (shift == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.shift_does_not_exist", request.getShiftCode()));
            }
            requirement.setShiftId(UUID.fromString(shift.getId().getValue()));
        }

        if (request.getPositionCode() != null) {
            var position = commonGrpcService.getPositionByCode(request.getPositionCode(), true);
            if (position == null) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.position_does_not_exist", request.getPositionCode()));
            }
            requirement.setPositionId(UUID.fromString(position.getId().getValue()));
        }

        ActiveStatus activeStatus = ActiveStatus.fromId(request.getActiveStatus());
        if (activeStatus == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.active_status_not_found", request.getActiveStatus()));
        }
        requirement.setActiveStatus(activeStatus);

        RequirementType type = RequirementType.fromId(request.getType());
        if (type == null) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.requirement_type_not_found", request.getType()));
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
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skill_requirement_code_empty"));
            }

            var dbSkillByCodeMap = commonGrpcService.getSkillsByCodes(reqSkillCodes).stream()
                    .collect(Collectors.toMap(Skill::getCode, Function.identity()));

            List<String> notFoundSkillCodes = reqSkillCodes.stream()
                    .filter(code -> !dbSkillByCodeMap.containsKey(code))
                    .toList();
            if (!notFoundSkillCodes.isEmpty()) {
                throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skills_not_found", String.join(", ", notFoundSkillCodes)));
            }

            Map<UUID, ScheduleSkillRequirement> dbSkillReqByIdMap = requirement.getSkillRequirements()
                    .stream().collect(Collectors.toMap(ScheduleSkillRequirement::getSkillId, Function.identity()));

            List<ScheduleSkillRequirement> toSaveSkills = new ArrayList<>();
            for (var skillReqDto : request.getSkillRequirements()) {
                String skillCode = skillReqDto.getSkillCode();
                if (!StringUtils.hasText(skillCode)) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skill_requirement_code_empty"));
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
                .orElseThrow(() -> new SchedulingException(messages.get("com.thworld.scheduling_service/error.schedule_requirement_not_found", uuid)));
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
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.expiry_date_cannot_be_before_effect_date"));
        }

        if (specificDate != null && expiryDate != null
                && DateUtils.isInRange(specificDate, effectDate, expiryDate)) {
            throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.specific_date_must_be_within_validity_range"));
        }

        // validate requirement type
        switch (requirement.getType()) {
            case BY_POSITION -> {
                if (requirement.getPositionId() == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.position_info_required"));
                }
            }
            case BY_SKILLS -> {
                if (requirement.getSkillRequirements().isEmpty()) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.skill_requirement_empty"));
                }
            }
        }
    }

    private Specification<ScheduleRequirement> buildScheduleRequirementSpecification(ScheduleRequirementFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, criteriaQuery, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code").as(String.class), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name").as(String.class), val));
            addIfHasText(where, f.getType(), val -> {
                RequirementType type = RequirementType.fromId(val);
                if (type == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_requirement_type"));
                }
                return cb.equal(root.get("type"), type);
            });
            addIfHasText(where, f.getBranchId(), val -> {
                UUID branchId = GeneralResources.convertStringToUUID(val);
                if (branchId == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_branch_id"));
                }
                return cb.equal(root.get("branchId"), branchId);
            });
            addIfHasText(where, f.getZoneId(), val -> {
                UUID zoneId = GeneralResources.convertStringToUUID(val);
                if (zoneId == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_zone_id"));
                }
                return cb.equal(root.get("zoneId"), zoneId);
            });
            addIfHasText(where, f.getShiftId(), val -> {
                UUID shiftId = GeneralResources.convertStringToUUID(val);
                if (shiftId == null) {
                    throw new SchedulingException(messages.get("com.thworld.scheduling_service/error.invalid_shift_id"));
                }
                return cb.equal(root.get("shiftId"), shiftId);
            });
            addIfNonNull(where, f.getDayType(), val -> cb.equal(root.get("dayType"), val));
            addIfNonNull(where, f.getMinStaffCount(), val -> cb.greaterThanOrEqualTo(root.get("minStaffCount"), val));

            if (f.getEffectDateFrom() != null && f.getEffectDateTo() != null) {
                where.add(cb.and(
                        cb.greaterThanOrEqualTo(root.get("effectDate"), f.getEffectDateFrom()),
                        cb.lessThanOrEqualTo(root.get("effectDate"), f.getEffectDateTo())));
            }

            if (f.getExpiryDateFrom() != null && f.getExpiryDateTo() != null) {
                where.add(cb.and(
                        cb.greaterThanOrEqualTo(root.get("expiryDate"), f.getExpiryDateFrom()),
                        cb.lessThanOrEqualTo(root.get("expiryDate"), f.getExpiryDateTo())));
            }
        });
    }
}
