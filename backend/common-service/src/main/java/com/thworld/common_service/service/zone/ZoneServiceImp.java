package com.thworld.common_service.service.zone;

import com.thworld.common_service.dto.zone.ZoneCreateForm;
import com.thworld.common_service.dto.zone.ZoneFilter;
import com.thworld.common_service.dto.zone.ZoneUpdateForm;
import com.thworld.common_service.dto.zone.ZoneDetails;
import com.thworld.common_service.dto.zone.ZoneResponse;
import com.thworld.common_service.entity.Branch;
import com.thworld.common_service.entity.Zone;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.BranchRepository;
import com.thworld.common_service.repository.ZoneRepository;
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

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ZoneServiceImp implements ZoneService {

    private final ZoneRepository zoneRepository;
    private final BranchRepository branchRepository;
    private final Messages messages;

    private static final int MAX_ZONE_TREE_DEPTH = 10;

    private static final Set<String> ALLOWED_ZONE_SORT_FIELDS = Set.of(
            "id", "code", "name", "capacity", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<ZoneResponse> getAll(Pageable pageable, ZoneFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_ZONE_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting zones with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<Zone> spec = buildSpecification(filter);
        Page<Zone> pageResult = zoneRepository.findAll(spec, safePageable);
        return pageResult.map(ZoneResponse::toDTO);
    }

    @Override
    public ZoneDetails getById(UUID id) {
        log.info("Getting zone by id: {}", id);
        Zone zone = zoneRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.zone_not_found", id)));
        return ZoneDetails.toDTO(zone);
    }

    @Override
    public ZoneDetails getByCode(String code) {
        log.info("Getting zone by code: {}", code);
        Zone zone = zoneRepository.findByCode(code)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.zone_not_found_by_code", code)));
        return ZoneDetails.toDTO(zone);
    }

    @Override
    public ZoneResponse create(ZoneCreateForm form) {
        log.info("Creating zone with code: {}", form.getCode());
        if (zoneRepository.existsByCode(form.getCode())) {
            throw new CommonException(messages.get("com.thworld.common_service/error.zone_code_already_exists", form.getCode()));
        }
        Zone zone = ZoneCreateForm.toEntity(form);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
        zone.setBranch(branch);

        if (form.getParentId() != null) {
            Zone parent = zoneRepository.findById(UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.zone_parent_not_found", form.getParentId())));
            zone.setParent(parent);
        }

        validateZoneHierarchy(zone.getId(), zone.getParent());
        Zone saved = zoneRepository.save(zone);
        return ZoneResponse.toDTO(saved);
    }

    @Override
    public ZoneResponse update(UUID id, ZoneUpdateForm form) {
        log.info("Updating zone with id: {}", id);
        Zone zone = zoneRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.zone_not_found", id)));

        zone.setName(form.getName());
        zone.setCapacity(form.getCapacity());
        zone.setDescription(form.getDescription());

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException(messages.get("com.thworld.common_service/error.zone_status_invalid", form.getStatus()));
        }
        zone.setStatus(status);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", form.getBranchId())));
        zone.setBranch(branch);

        if (form.getParentId() != null) {
            Zone parent = zoneRepository.findById(UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.zone_parent_not_found", form.getParentId())));
            zone.setParent(parent);
        }

        validateZoneHierarchy(zone.getId(), zone.getParent());
        Zone saved = zoneRepository.save(zone);
        return ZoneResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting zone with id: {}", id);
        if (!zoneRepository.existsById(id)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.zone_not_found", id));
        }
        zoneRepository.deleteById(id);
    }

    private Specification<Zone> buildSpecification(ZoneFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getCode(), val -> containsIgnoreCase(cb, root.get("code"), val));
            addIfHasText(where, f.getName(), val -> containsIgnoreCase(cb, root.get("name"), val));
            addIfHasText(where, f.getStatus(), val -> {
                ActiveStatus status = ActiveStatus.fromId(val);
                if (status == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.zone_status_not_found", val));
                }
                return cb.equal(root.get("status"), status);
            });
            addIfHasText(where, f.getBranchId(), val -> {
                try {
                    return cb.equal(root.get("branch").get("id"), UUID.fromString(val));
                } catch (IllegalArgumentException ex) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.branch_not_found", ""));
                }
            });
        });
    }

    private void validateZoneHierarchy(UUID currentZoneId, Zone candidateParent) {
        if (candidateParent == null) {
            return;
        }
        Set<UUID> visited = new HashSet<>();
        if (currentZoneId != null) {
            visited.add(currentZoneId);
        }
        Zone cursor = candidateParent;
        int depth = 0;
        while (cursor != null) {
            if (!visited.add(cursor.getId())) {
                throw new CommonException("Phát hiện vòng lặp phân cấp khu vực (Cyclic Zone Hierarchy)!");
            }
            if (++depth > MAX_ZONE_TREE_DEPTH) {
                throw new CommonException("Độ sâu phân cấp phân khu vượt quá giới hạn cho phép (" + MAX_ZONE_TREE_DEPTH + " cấp)!");
            }
            cursor = cursor.getParent();
        }
    }
}
