package com.thworld.common_service.service.branch;

import com.thworld.common_service.dto.branch.BranchCreateForm;
import com.thworld.common_service.dto.branch.BranchFilter;
import com.thworld.common_service.dto.branch.BranchUpdateForm;
import com.thworld.common_service.dto.branch.BranchDetails;
import com.thworld.common_service.dto.branch.BranchResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface BranchService {

    Page<BranchResponse> getAll(Pageable pageable, BranchFilter filter);

    BranchDetails getById(UUID id);

    BranchDetails getByCode(String code);

    BranchResponse create(BranchCreateForm form);

    BranchResponse update(UUID id, BranchUpdateForm form);

    void delete(UUID id);
}
