package com.thworld.common_service.service.apiconnection;

import com.thworld.common_service.dto.request.apiconnection.ApiConnectionCreateForm;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionFilter;
import com.thworld.common_service.dto.request.apiconnection.ApiConnectionUpdateForm;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionDetails;
import com.thworld.common_service.dto.response.apiconnection.ApiConnectionResponse;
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
