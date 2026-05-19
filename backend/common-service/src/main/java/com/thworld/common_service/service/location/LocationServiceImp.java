package com.thworld.common_service.service.location;

import com.thworld.common_service.dto.location.LocationCreateForm;
import com.thworld.common_service.dto.location.LocationFilter;
import com.thworld.common_service.dto.location.LocationUpdateForm;
import com.thworld.common_service.dto.location.LocationDetails;
import com.thworld.common_service.dto.location.LocationResponse;
import com.thworld.common_service.entity.Location;
import com.thworld.common_service.enumerate.LocationLevel;
import com.thworld.common_service.exception.CommonException;
import com.thworld.common_service.repository.LocationRepository;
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
public class LocationServiceImp implements LocationService {

    private final LocationRepository locationRepository;

    @Override
    public Page<LocationResponse> getAll(Pageable pageable, LocationFilter filter) {
        log.info("Getting locations with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Specification<Location> spec = buildSpecification(filter);
        Page<Location> pageResult = locationRepository.findAll(spec, pageable);
        return pageResult.map(LocationResponse::toDTO);
    }

    @Override
    public LocationDetails getById(UUID id) {
        log.info("Getting location by id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException("Location not found with id: " + id));
        return LocationDetails.toDTO(location);
    }

    @Transactional
    @Override
    public LocationResponse create(LocationCreateForm form) {
        log.info("Creating location with name: {}", form.getNameNormalized());
        Location location = LocationCreateForm.toEntity(form);
        validateLocation(
                form.getNameNormalized(),
                LocationLevel.fromId(form.getLevel()),
                form.getParentId() != null ? UUID.fromString(form.getParentId()) : null
        );

        if (form.getParentId() != null) {
            Location parent = locationRepository
                    .findById(java.util.UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent location not found with id: " + form.getParentId()));
            location.setParent(parent);
        }
        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public LocationResponse update(UUID id, LocationUpdateForm form) {
        log.info("Updating location with id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException("Location not found with id: " + id));

        validateLocation(
                form.getNameNormalized(),
                LocationLevel.fromId(form.getLevel()),
                form.getParentId() != null ? UUID.fromString(form.getParentId()) : null
        );

        if (form.getParentId() != null) {
            Location parent = locationRepository
                    .findById(java.util.UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent location not found with id: " + form.getParentId()));
            location.setParent(parent);
        }

        location.setNameNormalized(form.getNameNormalized());
        location.setNameVn(form.getNameVn());
        location.setNameEn(form.getNameEn());
        location.setLevel(LocationLevel.fromId(form.getLevel()));

        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting location with id: {}", id);
        if (!locationRepository.existsById(id)) {
            throw new CommonException("Location not found with id: " + id);
        }
        locationRepository.deleteById(id);
    }

    private void validateLocation(String nameNormalized, LocationLevel level, UUID parentId) {
        if (nameNormalized == null) {
            throw new  CommonException("Name normalized is null or empty");
        }

        if (level == null) {
            throw new  CommonException("Level is null or empty");
        }

        if (locationRepository.existsByNameNormalizedAndLevel(nameNormalized, level)) {
            throw new CommonException("Location already exists with name [" + nameNormalized + "] and level [" + level + "]");
        }

        if (parentId != null) {
            if (locationRepository.existsById(parentId)) {
                throw new CommonException("Parent Location not found with id: " + parentId);
            }

            if (locationRepository.existsByNameNormalizedAndLevelAndParentId(nameNormalized, level, parentId)) {
                throw new CommonException(
                        "Location already exists with name [" + nameNormalized
                                + "] - level [" + level.getId()
                                + "] - parent [" + parentId + "]"
                );
            }
        }
    }

    private Specification<Location> buildSpecification(LocationFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getNameVn())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("nameVn")),
                        "%" + filter.getNameVn().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getNameEn())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("nameEn")),
                        "%" + filter.getNameEn().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getNameNormalized())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("nameNormalized")),
                        "%" + filter.getNameNormalized().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getLevel())) {
                LocationLevel locationLevel = LocationLevel.fromId(filter.getLevel());
                if (locationLevel == null) {
                    throw new CommonException("Location level not found with id: " + filter.getLevel());
                }
                predicates.add(criteriaBuilder.equal(root.get("level"), locationLevel));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }
}
