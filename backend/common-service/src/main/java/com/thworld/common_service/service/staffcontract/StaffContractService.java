package com.thworld.common_service.service.staffcontract;

import com.thworld.common_service.dto.staffcontract.StaffContractCreateForm;
import com.thworld.common_service.dto.staffcontract.StaffContractFilter;
import com.thworld.common_service.dto.staffcontract.StaffContractUpdateForm;
import com.thworld.common_service.dto.staffcontract.StaffContractDetails;
import com.thworld.common_service.dto.staffcontract.StaffContractResponse;
import com.thworld.common_service.enumerate.ContractStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface StaffContractService {

    Page<StaffContractResponse> getAll(Pageable pageable, StaffContractFilter filter);

    StaffContractDetails getById(UUID id);

    StaffContractResponse create(StaffContractCreateForm form);

    StaffContractResponse update(UUID id, StaffContractUpdateForm form);

    StaffContractResponse updateContractStatus(UUID contractId, String statusId);

    void delete(UUID id);
}
