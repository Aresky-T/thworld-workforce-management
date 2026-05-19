package com.thworld.common_service.service.shift;

import com.thworld.common_service.dto.shift.ShiftCreateForm;
import com.thworld.common_service.dto.shift.ShiftFilter;
import com.thworld.common_service.dto.shift.ShiftUpdateForm;
import com.thworld.common_service.dto.shift.ShiftDetails;
import com.thworld.common_service.dto.shift.ShiftResponse;
import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Shift;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.ShiftType;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.ShiftRepository;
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
public class ShiftServiceImp implements ShiftService {

    private final ShiftRepository shiftRepository;
    private final BranchRepository branchRepository;

    @Override
    public Page<ShiftResponse> getAll(Pageable pageable, ShiftFilter filter) {
        log.info("Getting shifts with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Shift> spec = buildSpecification(filter);
        Page<Shift> pageResult = shiftRepository.findAll(spec, pageable);
        return pageResult.map(ShiftResponse::toDTO);
    }

    @Override
    public ShiftDetails getById(UUID id) {
        log.info("Getting shift by id: {}", id);
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new CommonException("Shift not found with id: " + id));
        return ShiftDetails.toDTO(shift);
    }

    @Override
    public ShiftResponse create(ShiftCreateForm form) {
        log.info("Creating shift with code: {}", form.getCode());
        /*if (shiftRepository.existsByCode(form.getCode())) {
            throw new CommonException("Shift with code " + form.getCode() + " already exists");
        }*/
        Shift shift = ShiftCreateForm.toEntity(form);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
        shift.setBranch(branch);

        if (shiftRepository.existsByCodeAndBranchId(form.getCode(), branch.getId())) {
            throw new CommonException("Shift " + form.getCode() + " already exists for branch id: " + form.getBranchId());
        }

        if (shift.getColorCode() == null) {
            shift.setColorCode("#93cdeb");
        }
        Shift saved = shiftRepository.save(shift);
        return ShiftResponse.toDTO(saved);
    }

    @Override
    public ShiftResponse update(UUID id, ShiftUpdateForm form) {
        log.info("Updating shift with id: {}", id);
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new CommonException("Shift not found with id: " + id));

        shift.setName(form.getName());
        shift.setStartTime(form.getStartTime());
        shift.setEndTime(form.getEndTime());
        shift.setDurationHours(form.getDurationHours());
        shift.setShiftType(ShiftType.fromId(form.getShiftType()));
        shift.setBreakMinutes(form.getBreakMinutes());
        shift.setColorCode(form.getColorCode());
        shift.setStatus(ActiveStatus.fromId(form.getStatus()));

        if (form.getBranchId() != null) {
            Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                    .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
            shift.setBranch(branch);
        }

        Shift saved = shiftRepository.save(shift);
        return ShiftResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting shift with id: {}", id);
        if (!shiftRepository.existsById(id)) {
            throw new CommonException("Shift not found with id: " + id);
        }
        shiftRepository.deleteById(id);
    }

    private Specification<Shift> buildSpecification(ShiftFilter filter) {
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

            if (StringUtils.hasText(filter.getShiftType())) {
                ShiftType shiftType = ShiftType.fromId(filter.getShiftType());
                if (shiftType == null) {
                    throw new CommonException("Shift type not found with id: " + filter.getShiftType());
                }
                predicates.add(criteriaBuilder.equal(root.get("shiftType"), filter.getShiftType()));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus status = ActiveStatus.fromId(filter.getStatus());
                if (status == null) {
                    throw new CommonException("Shift status not found with id: " + filter.getStatus());
                }
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }

            if (StringUtils.hasText(filter.getBranchId())) {
                predicates.add(criteriaBuilder.equal(root.get("branch").get("id"), UUID.fromString(filter.getBranchId())));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
