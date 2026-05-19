package com.thworld.common_service.service.zone;

import com.thworld.common_service.dto.zone.ZoneCreateForm;
import com.thworld.common_service.dto.zone.ZoneFilter;
import com.thworld.common_service.dto.zone.ZoneUpdateForm;
import com.thworld.common_service.dto.zone.ZoneDetails;
import com.thworld.common_service.dto.zone.ZoneResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface ZoneService {

    Page<ZoneResponse> getAll(Pageable pageable, ZoneFilter filter);

    ZoneDetails getById(UUID id);

    ZoneDetails getByCode(String code);

    ZoneResponse create(ZoneCreateForm form);

    ZoneResponse update(UUID id, ZoneUpdateForm form);

    void delete(UUID id);
}
