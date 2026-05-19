package com.thworld.auth_service.dto.group;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class GroupUpdateForm {
    private String name;
    private String description;
    private boolean fullAccessApi;
    private boolean fullAccessView;
    private String status;
}
