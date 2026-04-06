package com.thworld.common_service.service.location;

import com.thworld.common_service.dto.request.location.LocationCreateForm;
import com.thworld.common_service.dto.request.location.LocationFilter;
import com.thworld.common_service.dto.request.location.LocationUpdateForm;
import com.thworld.common_service.dto.response.location.LocationDetails;
import com.thworld.common_service.dto.response.location.LocationResponse;
import com.thworld.common_service.entity.Location;
import com.thworld.common_service.exception.CommonException;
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

    private Specification<Location> buildSpecification(LocationFilter filter) {
        return (root, query, criteriaBuilder) -> {
            if (filter == null) {
                return criteriaBuilder.conjunction();
            }

            List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filter.getName())) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("name")),
                        "%" + filter.getName().toLowerCase() + "%"
                ));
            }

            if (StringUtils.hasText(filter.getLevel())) {
                predicates.add(criteriaBuilder.equal(
                        root.get("level"),
                        filter.getLevel()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    @Override
    public LocationDetails getById(UUID id) {
        log.info("Getting location by id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException("Location not found with id: " + id));
        return LocationDetails.toDTO(location);
    }

    @Override
    public LocationResponse create(LocationCreateForm form) {
        log.info("Creating location with name: {}", form.getName());
        Location location = LocationCreateForm.toEntity(form);
        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Override
    public LocationResponse update(UUID id, LocationUpdateForm form) {
        log.info("Updating location with id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException("Location not found with id: " + id));

        if (form.getName() != null) {
            location.setName(form.getName());
        }
        if (form.getLevel() != null) {
            location.setLevel(com.thworld.common_service.enumerate.LocationLevel.fromId(form.getLevel()));
        }
        if (form.getParentId() != null) {
            Location parent = locationRepository.findById(java.util.UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException("Parent Location not found with id: " + form.getParentId()));
            location.setParent(parent);
        }

        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Override
    public void delete(UUID id) {
        log.info("Deleting location with id: {}", id);
        if (!locationRepository.existsById(id)) {
            throw new CommonException("Location not found with id: " + id);
        }
        locationRepository.deleteById(id);
    }
}
