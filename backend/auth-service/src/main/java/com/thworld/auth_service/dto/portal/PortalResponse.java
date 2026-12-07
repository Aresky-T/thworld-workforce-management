package com.thworld.auth_service.dto.portal;

import com.thworld.auth_service.entity.Portal;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortalResponse {
    private String id;
    private String code;
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String description;
    private String icon;
    private String basePath;
    private Integer sortOrder;
    private String status;

    public static PortalResponse toDTO(Portal portal) {
        if (portal == null) return null;
        return PortalResponse.builder()
                .id(portal.getId() != null ? portal.getId().toString() : null)
                .code(portal.getCode())
                .nameVi(portal.getNameVi())
                .nameEn(portal.getNameEn())
                .titleVi(portal.getTitleVi())
                .titleEn(portal.getTitleEn())
                .description(portal.getDescription())
                .icon(portal.getIcon())
                .basePath(portal.getBasePath())
                .sortOrder(portal.getSortOrder())
                .status(portal.getStatus() != null ? portal.getStatus().getId() : null)
                .build();
    }
}
