package com.thworld.auth_service.service.viewfunction;

import com.thworld.auth_service.dto.viewfunction.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface ViewFunctionService {

    Page<ViewFunctionResponse> getAll(Pageable pageable, ViewFunctionFilter filter);

    ViewFunctionDetails getById(UUID id);

    ViewFunctionDetails create(ViewFunctionCreateForm form);

    ViewFunctionDetails update(UUID id, ViewFunctionUpdateForm form);

    void delete(UUID id);
}
