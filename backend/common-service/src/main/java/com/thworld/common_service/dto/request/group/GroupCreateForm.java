package com.thworld.common_service.dto.request.group;

import com.thworld.common_service.entity.Group;
import com.thworld.common_service.enumerate.ActiveStatus;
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
    private String description;
    private ActiveStatus status;
    private List<String> userIds;
    private List<String> apiConnectionIds;
    private List<String> wfFunctionIds;

    public static Group toEntity(GroupCreateForm form) {
        return Group.builder()
                .code(form.getCode())
                .name(form.getName())
                .fullAccessApi(form.isFullAccessApi())
                .fullAccessView(form.isFullAccessView())
                .description(form.getDescription())
                .status(form.getStatus() != null ? form.getStatus() : ActiveStatus.ACTIVE)
                .build();
    }
}
