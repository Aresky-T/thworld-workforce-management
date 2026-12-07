package com.thworld.auth_service.service.portal;

import com.thworld.auth_service.dto.portal.PortalCreateForm;
import com.thworld.auth_service.dto.portal.PortalResponse;
import com.thworld.auth_service.dto.portal.PortalUpdateForm;
import com.thworld.auth_service.entity.Portal;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.exception.AuthException;
import com.thworld.auth_service.repository.PortalRepository;
import com.thworld.auth_service.util.JpaSpecUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PortalServiceImp implements PortalService {

    private final PortalRepository portalRepository;

    private static final Set<String> ALLOWED_PORTAL_SORT_FIELDS = Set.of(
            "id", "code", "nameVi", "nameEn", "titleVi", "titleEn",
            "basePath", "sortOrder", "status",
            "createdAt", "createdBy", "modifiedAt", "modifiedBy"
    );

    @Value("${thworld.config.pageable.max-page-size:100}")
    private Integer MAX_PAGE_SIZE;

    @Override
    public Page<PortalResponse> getAll(Pageable pageable) {
        log.info("Getting all portals with pagination: page={}, size={}", pageable.getPageNumber(), pageable.getPageSize());
        Pageable safePageable = JpaSpecUtils.sanitizePageable(
                pageable,
                ALLOWED_PORTAL_SORT_FIELDS,
                Sort.by(Sort.Direction.DESC, "createdAt"),
                MAX_PAGE_SIZE
        );
        return portalRepository.findAll(safePageable).map(PortalResponse::toDTO);
    }

    @Override
    public List<PortalResponse> getActivePortals() {
        log.info("Getting all active portals");
        return portalRepository.findByStatusOrderBySortOrder(ActiveStatus.ACTIVE)
                .stream()
                .map(PortalResponse::toDTO)
                .toList();
    }

    @Override
    public PortalResponse getById(UUID id) {
        log.info("Getting portal by id: {}", id);
        Portal portal = portalRepository.findById(id)
                .orElseThrow(() -> AuthException.of("Portal not found with id: " + id));
        return PortalResponse.toDTO(portal);
    }

    @Override
    public PortalResponse getByCode(String code) {
        log.info("Getting portal by code: {}", code);
        Portal portal = portalRepository.findByCode(code)
                .orElseThrow(() -> AuthException.of("Portal not found with code: " + code));
        return PortalResponse.toDTO(portal);
    }

    @Override
    @Transactional
    public PortalResponse create(PortalCreateForm form) {
        log.info("Creating portal with code: {}", form.getCode());
        if (portalRepository.existsByCode(form.getCode())) {
            throw AuthException.of("Portal code already exists: " + form.getCode());
        }

        Portal portal = PortalCreateForm.toEntity(form);
        Portal saved = portalRepository.save(portal);
        return PortalResponse.toDTO(saved);
    }

    @Override
    @Transactional
    public PortalResponse update(UUID id, PortalUpdateForm form) {
        log.info("Updating portal with id: {}", id);
        Portal portal = portalRepository.findById(id)
                .orElseThrow(() -> AuthException.of("Portal not found with id: " + id));

        if (form.getNameVi() != null) {
            portal.setNameVi(form.getNameVi());
        }
        if (form.getNameEn() != null) {
            portal.setNameEn(form.getNameEn());
        }
        if (form.getTitleVi() != null) {
            portal.setTitleVi(form.getTitleVi());
        }
        if (form.getTitleEn() != null) {
            portal.setTitleEn(form.getTitleEn());
        }
        if (form.getDescription() != null) {
            portal.setDescription(form.getDescription());
        }
        if (form.getIcon() != null) {
            portal.setIcon(form.getIcon());
        }
        if (form.getBasePath() != null) {
            portal.setBasePath(form.getBasePath());
        }
        if (form.getSortOrder() != null) {
            portal.setSortOrder(form.getSortOrder());
        }
        if (form.getStatus() != null) {
            ActiveStatus status = ActiveStatus.fromId(form.getStatus());
            if (status != null) {
                portal.setStatus(status);
            }
        }

        Portal updated = portalRepository.save(portal);
        return PortalResponse.toDTO(updated);
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        log.info("Deleting portal with id: {}", id);
        if (!portalRepository.existsById(id)) {
            throw AuthException.of("Portal not found with id: " + id);
        }
        portalRepository.deleteById(id);
    }
}
