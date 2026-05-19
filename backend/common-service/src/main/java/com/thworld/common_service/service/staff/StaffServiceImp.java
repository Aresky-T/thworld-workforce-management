package com.thworld.common_service.service.staff;

import com.google.common.base.Objects;
import com.thworld.common_service.dto.staff.*;
import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Position;
import com.thworld.common_service.entity.Staff;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.Gender;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.PositionRepository;
import com.thworld.common_service.repository.StaffRepository;
import com.thworld.common_service.service.user.UserGrpcService;
import com.thworld.grpc.service.v1.user.CreateUserRequest;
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
public class StaffServiceImp implements StaffService {

    private final StaffRepository staffRepository;
    private final BranchRepository branchRepository;
    private final PositionRepository positionRepository;
    private final UserGrpcService userGrpcService;

    @Override
    public Page<StaffResponse> getAll(Pageable pageable, StaffFilter filter) {
        log.info("Getting staffs with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Staff> spec = buildSpecification(filter);
        Page<Staff> pageResult = staffRepository.findAll(spec, pageable);
        return pageResult.map(StaffResponse::toDTO);
    }

    @Override
    public StaffDetails getById(UUID id) {
        log.info("Getting staff by id: {}", id);
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff not found with id: " + id));
        return StaffDetails.toDTO(staff);
    }

    @Override
    public StaffDetails getByCode(String code) {
        log.info("Getting staff by code: {}", code);
        Staff staff = staffRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Staff not found with code: " + code));
        return StaffDetails.toDTO(staff);
    }

    @Override
    public StaffResponse create(StaffCreateForm form) {
        log.info("Creating staff with name: {}", form.getFullNameNormalized());
        /*if (staffRepository.existsByCode(form.getCode())) {
            throw new CommonException("Staff with code " + form.getCode() + " already exists");
        }*/
        if (staffRepository.existsByEmail(form.getEmail())) {
            throw new CommonException("Staff with email " + form.getEmail() + " already exists");
        }
        if (staffRepository.existsByPhone(form.getPhone())) {
            throw new CommonException("Staff with phone " + form.getPhone() + " already exists");
        }
        Staff staff = StaffCreateForm.toEntity(form);

        if (staff.getGender() == null) {
            throw new CommonException("Staff gender not found with id: " + form.getGender());
        }

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
        staff.setBranch(branch);

        if (form.getPositionId() != null) {
            Position position = positionRepository.findById(UUID.fromString(form.getPositionId()))
                    .orElseThrow(() -> new CommonException("Position not found with id: " + form.getPositionId()));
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
            throw new IllegalArgumentException("Staff fullName must not be blank");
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

        throw new IllegalStateException("Cannot generate unique staff code after 5 attempts");

    }

    @Override
    public StaffResponse update(UUID id, StaffUpdateForm form) {
        log.info("Updating staff with id: {}", id);
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new CommonException("Staff not found with id: " + id));

        staff.setFullName(form.getFullName());
        staff.setAvatarUrl(form.getAvatarUrl());
        staff.setGender(Gender.fromId(form.getGender()));
        staff.setDateOfBirth(form.getDateOfBirth());
        staff.setAddress(form.getAddress());
        staff.setAccountId(form.getAccountId());

        if (staff.getGender() == null) {
            throw new CommonException("Staff gender not found with id: " + form.getGender());
        }

        if (!staff.getEmail().equals(form.getEmail()) && staffRepository.existsByEmail(form.getEmail())) {
            throw new CommonException("Staff with email " + form.getEmail() + " already exists");
        }
        staff.setEmail(form.getEmail());

        if (!staff.getPhone().equals(form.getPhone()) && staffRepository.existsByPhone(form.getPhone())) {
            throw new CommonException("Staff with phone " + form.getPhone() + " already exists");
        }
        staff.setPhone(form.getPhone());

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException("Staff status not found with id: " + form.getStatus());
        }
        staff.setStatus(status);


        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
        staff.setBranch(branch);

        if (form.getPositionId() != null) {
            Position position = positionRepository.findById(UUID.fromString(form.getPositionId()))
                    .orElseThrow(() -> new CommonException("Position not found with id: " + form.getPositionId()));
            staff.setPosition(position);
        } else {
            staff.setPosition(null);
        }

        Staff saved = staffRepository.save(staff);
        return StaffResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting staff with id: {}", id);
        if (!staffRepository.existsById(id)) {
            throw new CommonException("Staff not found with id: " + id);
        }
        staffRepository.deleteById(id);
    }

    @Transactional
    @Override
    public StaffDetails updatePosition(StaffPositionUpdateForm form) {
        log.info("Updating staff position");
        Staff staff = staffRepository.findByCode(form.getStaffCode())
                .orElseThrow(() -> new CommonException("Staff not found with code: " + form.getStaffCode()));

        Position position = positionRepository.findByCode(form.getPositionCode())
                .orElseThrow(() -> new CommonException("Position not found with code: " + form.getPositionCode()));

        if (staff.getPosition() != null && Objects.equal(staff.getPosition().getCode(), position.getCode())) {
            throw new CommonException("Failed to update staff position: mapping already exists");
        }

        staff.setPosition(position);
        return StaffDetails.toDTO(staffRepository.save(staff));
    }

    @Override
    public StaffAccountResponse createStaffAccount(UUID staffId) {
        try {
            Staff staff = staffRepository.findById(staffId)
                    .orElseThrow(() -> new CommonException("Staff not found with id: " + staffId));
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
        } catch (Exception e) {
            throw new CommonException("Failed to create staff account: " + e.getMessage());
        }
    }

    private Specification<Staff> buildSpecification(StaffFilter filter) {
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

            if (StringUtils.hasText(filter.getFullName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("fullName")),
                        "%" + filter.getFullName().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getEmail())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("email")),
                        "%" + filter.getEmail().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getPhone())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("phone")),
                        "%" + filter.getPhone().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus status = ActiveStatus.fromId(filter.getStatus());
                if (status == null) {
                    throw new CommonException("Staff status not found with id: " + filter.getStatus());
                }
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }

            if (StringUtils.hasText(filter.getBranchId())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("branch").get("id"),
                        UUID.fromString(filter.getBranchId())
                ));
            }

            if (StringUtils.hasText(filter.getPositionId())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("position").get("id"),
                        UUID.fromString(filter.getPositionId()))
                );
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
