package com.thworld.common_service.service.wffunction;

import com.thworld.common_service.dto.request.wffunction.WfFunctionCreateForm;
import com.thworld.common_service.dto.request.wffunction.WfFunctionFilter;
import com.thworld.common_service.dto.request.wffunction.WfFunctionUpdateForm;
import com.thworld.common_service.dto.response.wffunction.WfFunctionDetails;
import com.thworld.common_service.dto.response.wffunction.WfFunctionResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface WfFunctionService {

    Page<WfFunctionResponse> getAll(Pageable pageable, WfFunctionFilter filter);

    WfFunctionDetails getById(UUID id);

    WfFunctionResponse create(WfFunctionCreateForm form);

    WfFunctionResponse update(UUID id, WfFunctionUpdateForm form);

    void delete(UUID id);
}
