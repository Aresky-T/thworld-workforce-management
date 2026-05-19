package com.thworld.common_service.service.branch;

import com.thworld.common_service.dto.branch.BranchCreateForm;
import com.thworld.common_service.dto.branch.BranchFilter;
import com.thworld.common_service.dto.branch.BranchUpdateForm;
import com.thworld.common_service.dto.branch.BranchDetails;
import com.thworld.common_service.dto.branch.BranchResponse;
import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.enumerate.BranchLevel;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.LocationRepository;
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
import java.util.function.Consumer;
import java.util.function.Function;

@Slf4j
@Service
@RequiredArgsConstructor
public class BranchServiceImp implements BranchService {

    private final BranchRepository branchRepository;
    private final LocationRepository locationRepository;

    @Override
    public Page<BranchResponse> getAll(Pageable pageable, BranchFilter filter) {
        log.info("Getting branches with pagination: page={}, size={}", pageable.getPageNumber(),
                pageable.getPageSize());
        Specification<Branch> spec = buildSpecification(filter);
        Page<Branch> pageResult = branchRepository.findAll(spec, pageable);
        return pageResult.map(BranchResponse::toDTO);
    }

    @Override
    public BranchDetails getById(UUID id) {
        log.info("Getting branch by id: {}", id);
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new CommonException("Branch not found with id: " + id));
        return BranchDetails.toDTO(branch);
    }

    @Override
    public BranchDetails getByCode(String code) {
        log.info("Getting branch by code: {}", code);
        Branch branch = branchRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Branch not found with code: " + code));
        return BranchDetails.toDTO(branch);
    }

    @Override
    public BranchResponse create(BranchCreateForm form) {
        log.info("Creating branch with code: {}", form.getCode());
        if (branchRepository.existsByCode(form.getCode())) {
            throw new CommonException("Branch with code " + form.getCode() + " already exists");
        }
        Branch branch = BranchCreateForm.toEntity(form);
        getLocationAndSetToBranch(branch, form.getLocationId());
        Branch saved = branchRepository.save(branch);
        return BranchResponse.toDTO(saved);
    }

    @Override
    public BranchResponse update(UUID id, BranchUpdateForm form) {
        log.info("Updating branch with id: {}", id);
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new CommonException("Branch not found with id: " + id));

        /*if (branchRepository.existsByIdNotAndCode(id, form.getCode())) {
            throw new CommonException("Branch code " + form.getCode() + " already exists by another branch");
        }

        branch.setCode(form.getCode());*/
        branch.setName(form.getName());

        BranchLevel level = BranchLevel.fromId(form.getLevel());
        if (level == null) {
            throw new CommonException("Branch level not found with id: " + form.getLevel());
        }
        branch.setLevel(level);

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException("Branch status not found with id: " + form.getStatus());
        }
        branch.setStatus(status);

        getLocationAndSetToBranch(branch, form.getLocationId());
        Branch saved = branchRepository.save(branch);
        return BranchResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting branch with id: {}", id);
        if (!branchRepository.existsById(id)) {
            throw new CommonException("Branch not found with id: " + id);
        }
        branchRepository.deleteById(id);
    }

    private void getLocationAndSetToBranch(Branch branch, String locationId) {
        if (locationId != null) {
            Location location = locationRepository.findById(UUID.fromString(locationId))
                    .orElseThrow(() -> new CommonException("Location not found with id: " + locationId));
            branch.setLocation(location);
        }
    }

    private Specification<Branch> buildSpecification(BranchFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getCode())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("code")),
                        "%" + filter.getCode().toLowerCase() + "%"));
            }

            if (StringUtils.hasText(filter.getName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")),
                        "%" + filter.getName().toLowerCase() + "%"));
            }

            if (StringUtils.hasText(filter.getLevel())) {
                BranchLevel branchLevel = BranchLevel.fromId(filter.getLevel());
                if (branchLevel == null) {
                    throw new CommonException("Branch level not found with id: " + filter.getLevel());
                }
                predicates.add(criteriaBuilder.equal(root.get("level"), branchLevel));
            }

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus activeStatus = ActiveStatus.fromId(filter.getStatus());
                if (activeStatus == null) {
                    throw new CommonException("Branch status not found with id: " + filter.getStatus());
                }
                predicates.add(criteriaBuilder.equal(root.get("status"), activeStatus));
            }

            if (StringUtils.hasText(filter.getLocationId())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("location").get("id"),
                        UUID.fromString(filter.getLocationId())
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
