package com.thworld.auth_service.service.apiconnection;

import com.thworld.auth_service.dto.apiconnection.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface ApiConnectionService {

    Page<ApiConnectionResponse> getAll(Pageable pageable, ApiConnectionFilter filter);

    ApiConnectionDetails getById(UUID id);

    ApiConnectionResponse create(ApiConnectionCreateForm form);

    ApiConnectionResponse update(UUID id, ApiConnectionUpdateForm form);

    void delete(UUID id);
}
