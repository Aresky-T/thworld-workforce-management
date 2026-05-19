package com.thworld.common_service.dto.staff;

import lombok.Data;

@Data
public class StaffFilter {
    private String code;
    private String fullName;
    private String email;
    private String phone;
    private String status;
    private String branchId;
    private String positionId;
}
