package com.thworld.common_service.dto.request.sysvar;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SysvarUpdateForm {
    private String varValue;
    private String varDescription;
}
