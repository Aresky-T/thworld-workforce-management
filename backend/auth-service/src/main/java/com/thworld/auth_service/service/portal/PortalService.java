package com.thworld.auth_service.service.portal;

import com.thworld.auth_service.dto.portal.PortalCreateForm;
import com.thworld.auth_service.dto.portal.PortalResponse;
import com.thworld.auth_service.dto.portal.PortalUpdateForm;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface PortalService {
    Page<PortalResponse> getAll(Pageable pageable);
    List<PortalResponse> getActivePortals();
    PortalResponse getById(UUID id);
    PortalResponse getByCode(String code);
    PortalResponse create(PortalCreateForm form);
    PortalResponse update(UUID id, PortalUpdateForm form);
    void delete(UUID id);
}
