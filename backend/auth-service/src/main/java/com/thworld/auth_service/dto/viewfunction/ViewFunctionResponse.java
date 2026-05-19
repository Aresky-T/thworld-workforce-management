package com.thworld.auth_service.dto.viewfunction;

import com.thworld.auth_service.entity.ViewFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ViewFunctionResponse {
    private String id;
    private String code;
    private String name;
    private String detailUrl;
    private String status;

    public static ViewFunctionResponse toDTO(ViewFunction viewFunction) {
        return ViewFunctionResponse.builder()
                .id(viewFunction.getId().toString())
                .code(viewFunction.getCode())
                .name(viewFunction.getName())
                .detailUrl(viewFunction.getDetailUrl())
                .status(viewFunction.getStatus().getId())
                .build();
    }
}
