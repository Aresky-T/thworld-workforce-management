package com.thworld.common_service.service.staff;

import com.thworld.common_service.dto.staff.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface StaffService {

    Page<StaffResponse> getAll(Pageable pageable, StaffFilter filter);

    StaffDetails getById(UUID id);

    StaffDetails getByCode(String code);

    StaffResponse create(StaffCreateForm form);

    StaffResponse update(UUID id, StaffUpdateForm form);

    void delete(UUID id);

    StaffDetails updatePosition(StaffPositionUpdateForm form);

    StaffAccountResponse createStaffAccount(UUID staffId);
}
