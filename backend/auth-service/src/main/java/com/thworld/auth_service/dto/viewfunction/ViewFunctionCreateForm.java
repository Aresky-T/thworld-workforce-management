package com.thworld.auth_service.dto.viewfunction;

import com.thworld.auth_service.entity.ViewFunction;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ViewFunctionStatus;
import com.thworld.auth_service.enumerate.ViewFunctionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
public class ViewFunctionCreateForm {
    @NotNull(message = "Required code")
    @NotBlank(message = "Code cannot be blank!")
    private String code;

    @NotNull(message = "Required nameVi")
    @NotBlank(message = "nameVi cannot be blank!")
    private String nameVi;

    @NotNull(message = "Required nameEn")
    @NotBlank(message = "nameEn cannot be blank!")
    private String nameEn;

    private String titleVi;
    private String titleEn;
    private String routePath;

    @NotNull(message = "Required accessLevel")
    @NotBlank(message = "AccessLevel cannot be blank!")
    private String accessLevel;

    private String status;
    private String description;

    private UUID parentId;
    private UUID portalId;
    private String icon;
    private Integer sortOrder;
    private String funcType;

    public static ViewFunction toEntity(ViewFunctionCreateForm form) {
        return ViewFunction.builder()
                .code(form.getCode())
                .nameVi(form.getNameVi())
                .nameEn(form.getNameEn())
                .titleVi(form.getTitleVi())
                .titleEn(form.getTitleEn())
                .routePath(form.getRoutePath())
                .accessLevel(AccessLevel.fromId(form.getAccessLevel()))
                .status(form.getStatus() != null ? ViewFunctionStatus.fromId(form.getStatus()) : ViewFunctionStatus.ACTIVE)
                .description(form.getDescription())
                .icon(form.getIcon())
                .sortOrder(form.getSortOrder())
                .funcType(form.getFuncType() != null ? ViewFunctionType.fromId(form.getFuncType()) : ViewFunctionType.MENU_ITEM)
                .build();
    }
}

