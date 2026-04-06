package com.thworld.common_service.service.userbranch;

import com.thworld.common_service.dto.request.userbranch.UserBranchCreateForm;
import com.thworld.common_service.dto.request.userbranch.UserBranchFilter;
import com.thworld.common_service.dto.request.userbranch.UserBranchUpdateForm;
import com.thworld.common_service.dto.response.userbranch.UserBranchDetails;
import com.thworld.common_service.dto.response.userbranch.UserBranchResponse;
import com.thworld.common_service.entity.UserBranch;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.LocationRepository;
import com.thworld.common_service.repository.UserBranchRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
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
public class UserBranchServiceImp implements UserBranchService {

    private final UserBranchRepository userBranchRepository;
    private final LocationRepository locationRepository;

    @Override
    public Page<UserBranchResponse> getAll(Pageable pageable, UserBranchFilter filter) {
        try {
            Specification<UserBranch> spec = buildSpecification(filter);
            Page<UserBranch> pageResult = userBranchRepository.findAll(spec, pageable);
            List<UserBranchResponse> content = pageResult.getContent().stream()
                    .map(UserBranchResponse::toDTO).toList();
            return new PageImpl<>(content, pageable, pageResult.getTotalElements());
        } catch (Exception e) {
            log.error("Failed to get all userBranches: {}", e.getMessage(), e);
            throw new CommonException(e.getMessage());
        }
    }

    @Override
    public List<UserBranchResponse> getAll() {
        log.info("Getting all user branches");
        return userBranchRepository.findAll().stream()
                .map(UserBranchResponse::toDTO)
                .toList();
    }

    @Override
    public UserBranchDetails getById(UUID id) {
        log.info("Getting user branch by id: {}", id);
        UserBranch userBranch = userBranchRepository.findById(id)
                .orElseThrow(() -> new CommonException("UserBranch not found with id: " + id));
        return UserBranchDetails.toDTO(userBranch);
    }

    @Override
    public UserBranchDetails getByCode(String code) {
        log.info("Getting user branch by code: {}", code);
        UserBranch userBranch = userBranchRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("UserBranch not found with code: " + code));
        return UserBranchDetails.toDTO(userBranch);
    }

    @Transactional
    @Override
    public UserBranchResponse create(UserBranchCreateForm form) {
        log.info("Creating user branch with code: {}", form.getCode());
        UserBranch userBranch = UserBranchCreateForm.toEntity(form);

        if (form.getLocationId() != null) {
            locationRepository.findById(form.getLocationId()).ifPresent(userBranch::setLocation);
        }

        UserBranch saved = userBranchRepository.save(userBranch);
        return UserBranchResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public UserBranchResponse update(UUID id, UserBranchUpdateForm form) {
        log.info("Updating user branch with id: {}", id);
        UserBranch userBranch = userBranchRepository.findById(id)
                .orElseThrow(() -> new CommonException("UserBranch not found with id: " + id));

        userBranch.setName(form.getName());
        userBranch.setLevel(form.getLevel());
        userBranch.setStatus(form.getStatus());

        if (form.getLocationId() != null) {
            locationRepository.findById(form.getLocationId()).ifPresent(userBranch::setLocation);
        }

        UserBranch saved = userBranchRepository.save(userBranch);
        return UserBranchResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting user branch with id: {}", id);
        if (!userBranchRepository.existsById(id)) {
            throw new CommonException("UserBranch not found with id: " + id);
        }
        userBranchRepository.deleteById(id);
    }

    private Specification<UserBranch> buildSpecification(UserBranchFilter filter) {
        return (root, criteriaQuery, criteriaBuilder) -> {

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

            if (StringUtils.hasText(filter.getLevel())) {
                BranchLevel level = BranchLevel.fromId(filter.getLevel().trim());
                predicates.add(criteriaBuilder.equal(root.get("level"), level));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus status = ActiveStatus.fromId(filter.getStatus().trim());
                predicates.add(criteriaBuilder.equal(root.get("status"), status));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
