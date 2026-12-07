package com.thworld.auth_service.dto.portal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortalUpdateForm {
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String description;
    private String icon;
    private String basePath;
    private Integer sortOrder;
    private String status;
}
