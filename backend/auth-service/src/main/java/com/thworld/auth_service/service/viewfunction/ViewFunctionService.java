package com.thworld.auth_service.service.viewfunction;

import com.thworld.auth_service.dto.viewfunction.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface ViewFunctionService {

    Page<ViewFunctionResponse> getAll(Pageable pageable, ViewFunctionFilter filter);

    List<MenuTreeNodeDTO> getMenuTree(UUID portalId);

    List<String> getPermittedCodes(String username);

    Map<String, List<String>> getPermittedViewFuncCodesByPortalCodeMap(String username, String groupCode);

    ViewFunctionDetails getById(UUID id);

    ViewFunctionDetails create(ViewFunctionCreateForm form);

    ViewFunctionDetails update(UUID id, ViewFunctionUpdateForm form);

    void delete(UUID id);
}

