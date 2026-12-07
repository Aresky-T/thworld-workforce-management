package com.thworld.auth_service.dto.portal;

import com.thworld.auth_service.entity.Portal;
import com.thworld.auth_service.enumerate.ActiveStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortalCreateForm {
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
    private String description;
    private String icon;

    @NotNull(message = "Required basePath")
    @NotBlank(message = "basePath cannot be blank!")
    private String basePath;

    private Integer sortOrder;
    private String status;

    public static Portal toEntity(PortalCreateForm form) {
        return Portal.builder()
                .code(form.getCode())
                .nameVi(form.getNameVi())
                .nameEn(form.getNameEn())
                .titleVi(form.getTitleVi())
                .titleEn(form.getTitleEn())
                .description(form.getDescription())
                .icon(form.getIcon())
                .basePath(form.getBasePath())
                .sortOrder(form.getSortOrder())
                .status(form.getStatus() != null ? ActiveStatus.fromId(form.getStatus()) : ActiveStatus.ACTIVE)
                .build();
    }
}
