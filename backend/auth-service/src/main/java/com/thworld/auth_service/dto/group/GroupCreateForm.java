package com.thworld.auth_service.dto.group;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
public class GroupCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    private boolean fullAccessApi;
    private boolean fullAccessView;
    private boolean enableStaffQueries;
    private String description;
    private List<String> userIds;
    private List<String> apiConnectionIds;
    private List<String> viewFunctionIds;

    public static Group toEntity(GroupCreateForm form) {
        return Group.builder()
                .code(form.getCode())
                .name(form.getName())
                .fullAccessApi(form.isFullAccessApi())
                .fullAccessView(form.isFullAccessView())
                .enableStaffQueries(form.isEnableStaffQueries())
                .description(form.getDescription())
                .status(ActiveStatus.ACTIVE)
                .build();
    }
}
