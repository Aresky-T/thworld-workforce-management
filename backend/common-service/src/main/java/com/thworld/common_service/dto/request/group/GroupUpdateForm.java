package com.thworld.common_service.dto.request.group;

import com.thworld.common_service.enumerate.ActiveStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class GroupUpdateForm {
    private String name;
    private String description;
    private boolean fullAccessApi;
    private boolean fullAccessView;
    private ActiveStatus status;
}
