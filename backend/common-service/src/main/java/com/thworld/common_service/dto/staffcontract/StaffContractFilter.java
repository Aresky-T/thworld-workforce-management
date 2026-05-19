package com.thworld.common_service.dto.staffcontract;

import lombok.Data;

@Data
public class StaffContractFilter {
    private String staffId;
    private String contractNumber;
    private String contractType;
    private String status;
}
