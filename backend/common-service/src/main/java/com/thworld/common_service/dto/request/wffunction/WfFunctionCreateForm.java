package com.thworld.common_service.dto.request.wffunction;

import com.thworld.common_service.entity.WfFunction;
import com.thworld.common_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class WfFunctionCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    private String code;

    @NotNull(message = "Required name")
    @NotBlank(message = "Name cannot be blank!")
    private String name;

    @NotNull(message = "Required detail URL")
    @NotBlank(message = "Detail URL cannot be blank!")
    private String detailUrl;

    private String status;
    private String description;

    public static WfFunction toEntity(WfFunctionCreateForm form) {
        return WfFunction.builder()
                .code(form.getCode())
                .name(form.getName())
                .detailUrl(form.getDetailUrl())
                .status(form.getStatus() != null ? ActiveStatus.fromId(form.getStatus()) : ActiveStatus.ACTIVE)
                .description(form.getDescription())
                .build();
    }
}
