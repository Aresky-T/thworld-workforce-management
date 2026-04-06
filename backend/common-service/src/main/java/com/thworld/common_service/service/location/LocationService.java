package com.thworld.common_service.service.location;

import com.thworld.common_service.dto.request.location.LocationCreateForm;
import com.thworld.common_service.dto.request.location.LocationFilter;
import com.thworld.common_service.dto.request.location.LocationUpdateForm;
import com.thworld.common_service.dto.response.location.LocationDetails;
import com.thworld.common_service.dto.response.location.LocationResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface LocationService {

    Page<LocationResponse> getAll(Pageable pageable, LocationFilter filter);

    LocationDetails getById(UUID id);

    LocationResponse create(LocationCreateForm form);

    LocationResponse update(UUID id, LocationUpdateForm form);

    void delete(UUID id);
}
