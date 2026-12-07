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

import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShiftServiceImp implements ShiftService {

    private final ShiftRepository shiftRepository;
    private final BranchRepository branchRepository;
    private final Messages messages;

    private static final Set<String> ALLOWED_SHIFT_SORT_FIELDS = Set.of(
            "id", "code", "name", "startTime", "endTime",
            "durationHours", "shiftType", "breakMinutes", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<ShiftResponse> getAll(Pageable pageable, ShiftFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_SHIFT_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting shifts with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<Shift> spec = buildSpecification(filter);
        Page<Shift> pageResult = shiftRepository.findAll(spec, safePageable);
        return pageResult.map(ShiftResponse::toDTO);
    }

    @Override
    public ShiftDetails getById(UUID id) {
        log.info("Getting shift by id: {}", id);
        Shift shift = shiftRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.shift_not_found", id)));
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
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
        shift.setBranch(branch);

        if (shiftRepository.existsByCodeAndBranchId(form.getCode(), branch.getId())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.shift_already_exists_for_branch", form.getCode(), form.getBranchId()));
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
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.shift_not_found", id)));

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
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
            shift.setBranch(branch);
        }

        Shift saved = shiftRepository.save(shift);
        return ShiftResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting shift with id: {}", id);
        if (!shiftRepository.existsById(id)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.shift_not_found", id));
        }
        shiftRepository.deleteById(id);
    }

    private Specification<Shift> buildSpecification(ShiftFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfHasText(where, f.getShiftType(), val -> {
                ShiftType shiftType = ShiftType.fromId(val);
                if (shiftType == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.shift_type_not_found", val));
                }
                return cb.equal(root.get("shiftType"), shiftType);
            });
            addIfHasText(where, f.getStatus(), val -> {
                ActiveStatus status = ActiveStatus.fromId(val);
                if (status == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.shift_status_not_found", val));
                }
                return cb.equal(root.get("status"), status);
            });
            addIfHasText(where, f.getBranchId(), val -> {
                try {
                    return cb.equal(root.get("branch").get("id"), UUID.fromString(val));
                } catch (IllegalArgumentException e) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", val));
                }
            });
        });
    }
}
