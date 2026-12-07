package com.thworld.auth_service.dto.viewfunction;

import com.thworld.auth_service.entity.ViewFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MenuTreeNodeDTO {
    private String id;
    private String code;
    private String nameVi;
    private String nameEn;
    private String titleVi;
    private String titleEn;
    private String routePath;
    private String icon;
    private String funcType;
    private Integer sortOrder;

    @Builder.Default
    private List<MenuTreeNodeDTO> children = new ArrayList<>();

    public static MenuTreeNodeDTO fromEntity(ViewFunction entity) {
        if (entity == null) return null;
        return MenuTreeNodeDTO.builder()
                .id(entity.getId() != null ? entity.getId().toString() : null)
                .code(entity.getCode())
                .nameVi(entity.getNameVi())
                .nameEn(entity.getNameEn())
                .titleVi(entity.getTitleVi())
                .titleEn(entity.getTitleEn())
                .routePath(entity.getRoutePath())
                .icon(entity.getIcon())
                .funcType(entity.getFuncType() != null ? entity.getFuncType().getId() : null)
                .sortOrder(entity.getSortOrder())
                .children(new ArrayList<>())
                .build();
    }
}
