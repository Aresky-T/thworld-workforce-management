package com.thworld.common_service.service.userbranch;

import com.thworld.common_service.dto.request.userbranch.UserBranchCreateForm;
import com.thworld.common_service.dto.request.userbranch.UserBranchFilter;
import com.thworld.common_service.dto.request.userbranch.UserBranchUpdateForm;
import com.thworld.common_service.dto.response.userbranch.UserBranchDetails;
import com.thworld.common_service.dto.response.userbranch.UserBranchResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface UserBranchService {

    Page<UserBranchResponse> getAll(Pageable pageable, UserBranchFilter filter);

    List<UserBranchResponse> getAll();

    UserBranchDetails getById(UUID id);

    UserBranchDetails getByCode(String code);

    UserBranchResponse create(UserBranchCreateForm form);

    UserBranchResponse update(UUID id, UserBranchUpdateForm form);

    void delete(UUID id);
}
