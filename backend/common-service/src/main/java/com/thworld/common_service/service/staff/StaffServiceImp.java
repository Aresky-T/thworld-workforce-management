package com.thworld.common_service.service.staff;

import com.google.common.base.Objects;
import com.thworld.common_service.dto.staff.*;
import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Position;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.Gender;
import com.thworld.common_service.event.CacheInvalidationEvent;
import com.thworld.common_service.event.publisher.RedisEventPublisher;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.PositionRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.utils.JpaSpecUtils;
import com.thworld.common_service.utils.Messages;
import com.thworld.common_service.service.user.UserGrpcService;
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
public class StaffServiceImp implements StaffService {

    private final StaffRepository staffRepository;
    private final BranchRepository branchRepository;
    private final PositionRepository positionRepository;
    private final UserGrpcService userGrpcService;
    private final Messages messages;
    private final RedisEventPublisher redisEventPublisher;

    private static final Set<String> ALLOWED_STAFF_SORT_FIELDS = Set.of(
            "id", "code", "fullName", "fullNameNormalized", "gender",
            "dateOfBirth", "email", "phone", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<StaffResponse> getAll(Pageable pageable, StaffFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_STAFF_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting staffs with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<Staff> spec = buildSpecification(filter);
        Page<Staff> pageResult = staffRepository.findAll(spec, safePageable);
        return pageResult.map(StaffResponse::toDTO);
    }

    @Override
    public List<StaffDetails> getAllByBranchIdWithDetails(UUID branchId) {
        log.info("Getting staffs list by branchid: {}", branchId);
        return staffRepository.findByBranchId(branchId)
                .stream().map(StaffDetails::toDTO).toList();
    }

    @Override
    public StaffDetails getById(UUID id) {
        log.info("Getting staff by id: {}", id);
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found", id)));
        return StaffDetails.toDTO(staff);
    }

    @Override
    public StaffDetails getByCode(String code) {
        log.info("Getting staff by code: {}", code);
        Staff staff = staffRepository.findByCode(code)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found_by_code", code)));
        return StaffDetails.toDTO(staff);
    }

    @Override
    public StaffDetails getByAccountId(UUID accountId) {
        log.debug("Getting staff by accountId: {}", accountId);
        Staff staff = staffRepository.findByAccountId(accountId)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found_by_code", accountId)));
        return StaffDetails.toDTO(staff);
    }

    @Transactional
    @Override
    public StaffResponse create(StaffCreateForm form) {
        log.info("Creating staff with name: {}", form.getFullNameNormalized());
        /*if (staffRepository.existsByCode(form.getCode())) {
            throw new CommonException("Staff with code " + form.getCode() + " already exists");
        }*/
        if (staffRepository.existsByEmail(form.getEmail())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_email_already_exists", form.getEmail()));
        }
        if (staffRepository.existsByPhone(form.getPhone())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_phone_already_exists", form.getPhone()));
        }
        Staff staff = StaffCreateForm.toEntity(form);

        if (staff.getGender() == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_gender_not_found", form.getGender()));
        }

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
        staff.setBranch(branch);

        if (form.getPositionId() != null) {
            Position position = positionRepository.findById(UUID.fromString(form.getPositionId()))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.position_not_found_by_id", form.getPositionId())));
            staff.setPosition(position);
        } else {
            staff.setPosition(null);
        }

        staff.setCode(generateStaffCode(staff.getFullNameNormalized()));
        Staff saved = staffRepository.save(staff);
        return StaffResponse.toDTO(saved);
    }

    private String generateStaffCode(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            throw new IllegalArgumentException(messages.get("com.thworld.common_service/error.staff_fullname_blank"));
        }

        // Normalize: bỏ khoảng trắng dư
        String[] parts = fullName.toLowerCase().trim().split("\\s+");

        // Tên chính (last name)
        String lastNameRaw = parts[parts.length - 1].toLowerCase();
        String lastName = Character.toUpperCase(lastNameRaw.charAt(0)) + lastNameRaw.substring(1);

        // Lấy chữ cái đầu của họ + tên đệm
        StringBuilder initials = new StringBuilder();
        for (int i = 0; i < parts.length - 1; i++) {
            initials.append(Character.toUpperCase(parts[i].charAt(0)));
        }

        String baseCode = lastName + initials;
        long maxCodeSuffix = staffRepository.findMaxSuffix(baseCode);

        // Retry tối đa 5 lần
        for (int i = 0; i < 5; i++) {
            String candidate = baseCode + (maxCodeSuffix + 1);
            if (!staffRepository.existsByCode(candidate)) {
                return candidate;
            }
        }

        throw new IllegalStateException(messages.get("com.thworld.common_service/error.staff_code_generation_failed"));

    }

    @Transactional
    @Override
    public StaffResponse update(UUID id, StaffUpdateForm form) {
        log.info("Updating staff with id: {}", id);
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found", id)));

        staff.setFullName(form.getFullName());
        staff.setFullNameNormalized(form.getFullNameNormalized());
        staff.setAvatarUrl(form.getAvatarUrl());
        staff.setGender(Gender.fromId(form.getGender()));
        staff.setDateOfBirth(form.getDateOfBirth());
        staff.setAddress(form.getAddress());
        // staff.setAccountId(form.getAccountId());

        if (staff.getGender() == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_gender_not_found", form.getGender()));
        }

        if (!staff.getEmail().equals(form.getEmail()) && staffRepository.existsByEmail(form.getEmail())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_email_already_exists", form.getEmail()));
        }
        staff.setEmail(form.getEmail());

        if (!staff.getPhone().equals(form.getPhone()) && staffRepository.existsByPhone(form.getPhone())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_phone_already_exists", form.getPhone()));
        }
        staff.setPhone(form.getPhone());

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_status_not_found", form.getStatus()));
        }
        staff.setStatus(status);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
        staff.setBranch(branch);

        if (form.getPositionId() != null) {
            Position position = positionRepository.findById(UUID.fromString(form.getPositionId()))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.position_not_found_by_id", form.getPositionId())));
            staff.setPosition(position);
        } else {
            staff.setPosition(null);
        }

        Staff saved = staffRepository.save(staff);
        publishCacheInvalidation(saved);
        return StaffResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting staff with id: {}", id);
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found", id)));
        publishCacheInvalidation(staff);
        staffRepository.delete(staff);
    }

    @Transactional
    @Override
    public StaffDetails updatePosition(StaffPositionUpdateForm form) {
        log.info("Updating staff position");
        Staff staff = staffRepository.findByCode(form.getStaffCode())
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found_by_code", form.getStaffCode())));

        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.position_not_found_by_code", form.getPositionCode())));

        if (staff.getPosition() != null && Objects.equal(staff.getPosition().getCode(), position.getCode())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_position_mapping_already_exists"));
        }

        staff.setPosition(position);
        return StaffDetails.toDTO(staffRepository.save(staff));
    }

    @Override
    public StaffAccountResponse createStaffAccount(UUID staffId, StaffAccountCreateForm form) {
        try {
            Staff staff = staffRepository.findById(staffId)
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.staff_not_found", staffId)));

            if (!staff.getCode().equals(form.getUsername())) {
                throw new CommonException(messages.get("com.thworld.common_service/error.staff_username_mismatch", staff.getCode()));
            }
            if (!staff.getEmail().equals(form.getEmail())) {
                throw new CommonException(messages.get("com.thworld.common_service/error.staff_email_mismatch", staff.getEmail()));
            }

            var userResponse = userGrpcService.createUserByStaff(staff);
            if (userResponse.isPresent()) {
                var user = userResponse.get();
                staff.setAccountId(UUID.fromString(user.getId()));
                staffRepository.save(staff);

                return StaffAccountResponse.builder()
                        .username(user.getUsername())
                        .email(user.getEmail().getValue())
                        .build();
            }
            return null;
        } catch (CommonException e) {
            throw e;
        } catch (Exception e) {
            throw new CommonException(messages.get("com.thworld.common_service/error.staff_account_creation_failed", e.getMessage()));
        }
    }

    private Specification<Staff> buildSpecification(StaffFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getFullName(), val -> containsIgnoreCase(cb, root.get("fullName"), val));
            addIfHasText(where, f.getEmail(), val -> containsIgnoreCase(cb, root.get("email"), val));
            addIfHasText(where, f.getPhone(), val -> containsIgnoreCase(cb, root.get("phone"), val));
            addIfHasText(where, f.getStatus(), val -> {
                ActiveStatus status = ActiveStatus.fromId(val);
                if (status == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.staff_status_not_found", val));
                }
                return cb.equal(root.get("status"), status);
            });
            addIfHasText(where, f.getBranchId(), val -> cb.equal(root.get("branch").get("id"), UUID.fromString(val)));
            addIfHasText(where, f.getPositionId(), val -> cb.equal(root.get("position").get("id"), UUID.fromString(val)));
        });
    }

    private void publishCacheInvalidation(Staff staff) {
        if (staff == null) return;
        CacheInvalidationEvent event = CacheInvalidationEvent.builder()
                .entityType("STAFF")
                .staffId(staff.getId().toString())
                .accountId(staff.getAccountId() != null ? staff.getAccountId().toString() : "")
                .branchId(staff.getBranch() != null ? staff.getBranch().getId().toString() : "")
                .build();
        redisEventPublisher.publish(event);
    }
}
