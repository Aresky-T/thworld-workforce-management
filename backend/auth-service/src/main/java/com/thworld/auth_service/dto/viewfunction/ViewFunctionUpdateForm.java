package com.thworld.auth_service.dto.viewfunction;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ViewFunctionUpdateForm {
    private String name;
    private String detailUrl;
    private String status;
    private String description;
}
