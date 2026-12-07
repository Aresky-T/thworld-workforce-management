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

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import static com.thworld.common_service.utils.JpaSpecUtils.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class LocationServiceImp implements LocationService {

    private final LocationRepository locationRepository;
    private final Messages messages;

    private static final Set<String> ALLOWED_LOCATION_SORT_FIELDS = Set.of(
            "id", "nameVn", "nameEn", "nameNormalized", "level",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    private static final int MAX_LOCATION_TREE_DEPTH = 10;

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<LocationResponse> getAll(Pageable pageable, LocationFilter filter) {
        Pageable safePageable = sanitizePageable(
                pageable,
                ALLOWED_LOCATION_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "modifiedAt", "createdAt"),
                MAX_PAGE_SIZE
        );
        log.info("Getting locations with pagination: page={}, size={}", safePageable.getPageNumber(), safePageable.getPageSize());
        Specification<Location> spec = buildSpecification(filter);
        Page<Location> pageResult = locationRepository.findAll(spec, safePageable);
        return pageResult.map(LocationResponse::toDTO);
    }

    @Override
    public LocationDetails getById(UUID id) {
        log.info("Getting location by id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.location_not_found", id)));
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
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.parent_location_not_found", form.getParentId())));
            location.setParent(parent);
        }

        validateLocationHierarchy(location.getId(), location.getParent());
        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public LocationResponse update(UUID id, LocationUpdateForm form) {
        log.info("Updating location with id: {}", id);
        Location location = locationRepository.findById(id)
                .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.location_not_found", id)));

        validateLocation(
                form.getNameNormalized(),
                LocationLevel.fromId(form.getLevel()),
                form.getParentId() != null ? UUID.fromString(form.getParentId()) : null
        );

        if (form.getParentId() != null) {
            Location parent = locationRepository
                    .findById(java.util.UUID.fromString(form.getParentId()))
                    .orElseThrow(() -> new CommonException(messages.get("com.thworld.common_service/error.parent_location_not_found", form.getParentId())));
            location.setParent(parent);
        }

        location.setNameNormalized(form.getNameNormalized());
        location.setNameVn(form.getNameVn());
        location.setNameEn(form.getNameEn());
        location.setLevel(LocationLevel.fromId(form.getLevel()));

        validateLocationHierarchy(location.getId(), location.getParent());
        Location saved = locationRepository.save(location);
        return LocationResponse.toDTO(saved);
    }

    @Transactional
    @Override
    public void delete(UUID id) {
        log.info("Deleting location with id: {}", id);
        if (!locationRepository.existsById(id)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.location_not_found", id));
        }
        locationRepository.deleteById(id);
    }

    private void validateLocation(String nameNormalized, LocationLevel level, UUID parentId) {
        if (nameNormalized == null) {
            throw new  CommonException(messages.get("com.thworld.common_service/error.location_name_normalized_required"));
        }

        if (level == null) {
            throw new  CommonException(messages.get("com.thworld.common_service/error.location_level_required"));
        }

        if (locationRepository.existsByNameNormalizedAndLevel(nameNormalized, level)) {
            throw new CommonException(messages.get("com.thworld.common_service/error.location_already_exists", nameNormalized, level));
        }

        if (parentId != null) {
            if (locationRepository.existsByNameNormalizedAndLevelAndParentId(nameNormalized, level, parentId)) {
                throw new CommonException(
                        messages.get("com.thworld.common_service/error.location_with_parent_already_exists",
                                nameNormalized, level.getId(), parentId)
                );
            }
        }
    }

    private void validateLocationHierarchy(UUID currentId, Location candidateParent) {
        if (candidateParent == null) return;
        Set<UUID> visited = new HashSet<>();
        if (currentId != null) {
            visited.add(currentId);
        }
        Location cursor = candidateParent;
        int depth = 0;
        while (cursor != null) {
            if (!visited.add(cursor.getId())) {
                throw new CommonException("Phát hiện vòng lặp phân cấp địa điểm (Cyclic Location Tree)!");
            }
            if (++depth > MAX_LOCATION_TREE_DEPTH) {
                throw new CommonException("Cây địa điểm vượt quá độ sâu tối đa cho phép (" + MAX_LOCATION_TREE_DEPTH + " cấp)!");
            }
            cursor = cursor.getParent();
        }
    }

    private Specification<Location> buildSpecification(LocationFilter filter) {
        return JpaSpecUtils.buildSpecification(filter, (root, query, cb, f, where) -> {
            addIfHasText(where, f.getNameVn(), val -> containsIgnoreCase(cb, root.get("nameVn"), val));
            addIfHasText(where, f.getNameEn(), val -> containsIgnoreCase(cb, root.get("nameEn"), val));
            addIfHasText(where, f.getNameNormalized(), val -> containsIgnoreCase(cb, root.get("nameNormalized"), val));
            addIfHasText(where, f.getLevel(), val -> {
                LocationLevel locationLevel = LocationLevel.fromId(val);
                if (locationLevel == null) {
                    throw new CommonException(messages.get("com.thworld.common_service/error.location_level_not_found", val));
                }
                return cb.equal(root.get("level"), locationLevel);
            });
        });
    }
}
