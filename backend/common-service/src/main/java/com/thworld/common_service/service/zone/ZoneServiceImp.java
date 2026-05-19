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
public class ZoneServiceImp implements ZoneService {

    private final ZoneRepository zoneRepository;
    private final BranchRepository branchRepository;

    @Override
    public Page<ZoneResponse> getAll(Pageable pageable, ZoneFilter filter) {
        log.info("Getting zones with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Zone> spec = buildSpecification(filter);
        Page<Zone> pageResult = zoneRepository.findAll(spec, pageable);
        return pageResult.map(ZoneResponse::toDTO);
    }

    @Override
    public ZoneDetails getById(UUID id) {
        log.info("Getting zone by id: {}", id);
        Zone zone = zoneRepository.findById(id)
                .orElseThrow(() -> new CommonException("Zone not found with id: " + id));
        return ZoneDetails.toDTO(zone);
    }

    @Override
    public ZoneDetails getByCode(String code) {
        log.info("Getting zone by code: {}", code);
        Zone zone = zoneRepository.findByCode(code)
                .orElseThrow(() -> new CommonException("Zone not found with code: " + code));
        return ZoneDetails.toDTO(zone);
    }

    @Override
    public ZoneResponse create(ZoneCreateForm form) {
        log.info("Creating zone with code: {}", form.getCode());
        if (zoneRepository.existsByCode(form.getCode())) {
            throw new CommonException("Zone with code " + form.getCode() + " already exists");
        }
        Zone zone = ZoneCreateForm.toEntity(form);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
        zone.setBranch(branch);

        if (form.getParentId() != null) {
            Zone parent = zoneRepository.findById(UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent zone not found with id: " + form.getParentId()));
            zone.setParent(parent);
        }

        Zone saved = zoneRepository.save(zone);
        return ZoneResponse.toDTO(saved);
    }

    @Override
    public ZoneResponse update(UUID id, ZoneUpdateForm form) {
        log.info("Updating zone with id: {}", id);
        Zone zone = zoneRepository.findById(id)
                .orElseThrow(() -> new CommonException("Zone not found with id: " + id));

        zone.setName(form.getName());
        zone.setCapacity(form.getCapacity());
        zone.setDescription(form.getDescription());

        ActiveStatus status = ActiveStatus.fromId(form.getStatus());
        if (status == null) {
            throw new CommonException("Invalid zone status value: " + form.getStatus());
        }
        zone.setStatus(status);

        Branch branch = branchRepository.findById(UUID.fromString(form.getBranchId()))
                .orElseThrow(() -> new CommonException("Branch not found with id: " + form.getBranchId()));
        zone.setBranch(branch);

        if (form.getParentId() != null) {
            Zone parent = zoneRepository.findById(UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent zone not found with id: " + form.getParentId()));
            zone.setParent(parent);
        }

        Zone saved = zoneRepository.save(zone);
        return ZoneResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting zone with id: {}", id);
        if (!zoneRepository.existsById(id)) {
            throw new CommonException("Zone not found with id: " + id);
        }
        zoneRepository.deleteById(id);
    }

    private Specification<Zone> buildSpecification(ZoneFilter filter) {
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

            if (StringUtils.hasText(filter.getStatus())) {
                ActiveStatus status = ActiveStatus.fromId(filter.getStatus());
                if (status == null) {
                    throw new CommonException("Zone status not found with id: " + filter.getStatus());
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
