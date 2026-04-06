package com.thworld.common_service.dto.request.wffunction;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class WfFunctionUpdateForm {
    private String name;
    private String detailUrl;
    private String status;
    private String description;
}
