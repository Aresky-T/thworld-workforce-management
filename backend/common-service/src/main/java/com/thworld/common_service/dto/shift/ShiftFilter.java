package com.thworld.common_service.dto.shift;

import lombok.Data;

@Data
public class ShiftFilter {
    private String code;
    private String name;
    private String branchId;
    private String shiftType;
    private String status;
}
