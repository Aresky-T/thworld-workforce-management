package com.thworld.common_service.service.shift;

import com.thworld.common_service.dto.shift.ShiftCreateForm;
import com.thworld.common_service.dto.shift.ShiftFilter;
import com.thworld.common_service.dto.shift.ShiftUpdateForm;
import com.thworld.common_service.dto.shift.ShiftDetails;
import com.thworld.common_service.dto.shift.ShiftResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface ShiftService {

    Page<ShiftResponse> getAll(Pageable pageable, ShiftFilter filter);

    ShiftDetails getById(UUID id);

    ShiftResponse create(ShiftCreateForm form);

    ShiftResponse update(UUID id, ShiftUpdateForm form);

    void delete(UUID id);
}
