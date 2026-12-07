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
import com.thworld.common_service.event.CacheInvalidationEvent;
import com.thworld.common_service.event.publisher.RedisEventPublisher;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.LocationRepository;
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
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class BranchServiceImp implements BranchService {

    private final BranchRepository branchRepository;
    private final LocationRepository locationRepository;
    private final Messages messages;
    private final RedisEventPublisher redisEventPublisher;

    private static final Set<String> ALLOWED_BRANCH_SORT_FIELDS = Set.of(
            "id", "code", "name", "level", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<BranchResponse> getAll(Pageable pageable, BranchFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_BRANCH_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting branches with pagination: page={}, size={}", safePageable.getPageNumber(),
                safePageable.getPageSize());
        Specification<Branch> spec = buildSpecification(filter);
        Page<Branch> pageResult = branchRepository.findAll(spec, safePageable);
        return pageResult.map(BranchResponse::toDTO);
    }

    @Override
    public BranchDetails getById(UUID id) {
        log.info("Getting branch by id: {}", id);
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", id)));
        return BranchDetails.toDTO(branch);
    }

    @Override
    public BranchDetails getByCode(String code) {
        log.info("Getting branch by code: {}", code);
        Branch branch = branchRepository.findByCode(code)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found_by_code", code)));
        return BranchDetails.toDTO(branch);
    }

    @Transactional
    @Override
    public BranchResponse create(BranchCreateForm form) {
        log.info("Creating branch with code: {}", form.getCode());
        if (branchRepository.existsByCode(form.getCode())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.branch_code_already_exists", form.getCode()));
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
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", id)));

        /*if (branchRepository.existsByIdNotAndCode(id, form.getCode())) {
            throw new CommonException("Branch code " + form.getCode() + " already exists by another branch");
        }

        branch.setCode(form.getCode());*/
        branch.setName(form.getName());

        BranchLevel level = BranchLevel.fromId(form.getLevel());
        if (level == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.branch_level_not_found", form.getLevel()));
        }
        branch.setLevel(level);

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.branch_status_not_found", form.getStatus()));
        }
        branch.setStatus(status);

        getLocationAndSetToBranch(branch, form.getLocationId());
        Branch saved = branchRepository.save(branch);
        publishCacheInvalidate(saved);
        return BranchResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting branch with id: {}", id);
        Branch branch = branchRepository.findById(id)
                        .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", id)));
        publishCacheInvalidate(branch);
        branchRepository.delete(branch);
    }

    private void getLocationAndSetToBranch(Branch branch, String locationId) {
        if (locationId != null) {
            Location location = locationRepository.findById(UUID.fromString(locationId))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.location_not_found", locationId)));
            branch.setLocation(location);
        }
    }

    private Specification<Branch> buildSpecification(BranchFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfHasText(where, f.getLevel(), val -> {
                BranchLevel branchLevel = BranchLevel.fromId(val);
                if (branchLevel == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.branch_level_not_found", val));
                }
                return cb.equal(root.get("level"), branchLevel);
            });
            addIfHasText(where, f.getStatus(), val -> {
                ActiveStatus activeStatus = ActiveStatus.fromId(val);
                if (activeStatus == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.branch_status_not_found", val));
                }
                return cb.equal(root.get("status"), activeStatus);
            });
            addIfHasText(where, f.getLocationId(), val -> {
                try {
                    UUID locationId = UUID.fromString(val);
                    return cb.equal(root.get("location").get("id"), locationId);
                } catch (IllegalArgumentException e) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.branch_location_id_invalid", val));
                }
            });
        });
    }

    private void publishCacheInvalidate(Branch branch) {
        if (branch == null) return;
        redisEventPublisher.publish(
                CacheInvalidationEvent.builder()
                        .entityType("BRANCH")
                        .branchId(branch.getId().toString())
                        .build()
        );
    }
}
