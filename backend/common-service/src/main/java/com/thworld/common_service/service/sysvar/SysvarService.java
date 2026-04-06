package com.thworld.common_service.service.sysvar;

import com.thworld.common_service.dto.request.sysvar.SysvarCreateForm;
import com.thworld.common_service.dto.request.sysvar.SysvarFilter;
import com.thworld.common_service.dto.request.sysvar.SysvarUpdateForm;
import com.thworld.common_service.dto.response.sysvar.SysvarDetails;
import com.thworld.common_service.dto.response.sysvar.SysvarResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface SysvarService {

    Page<SysvarResponse> getAll(Pageable pageable, SysvarFilter filter);

    SysvarDetails getById(UUID id);

    SysvarResponse create(SysvarCreateForm form);

    SysvarResponse update(UUID id, SysvarUpdateForm form);

    void delete(UUID id);
}
