package com.thworld.common_service.dto.response.wffunction;

import com.thworld.common_service.entity.WfFunction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WfFunctionResponse {
    private String id;
    private String code;
    private String name;
    private String detailUrl;
    private String status;

    public static WfFunctionResponse toDTO(WfFunction wfFunction) {
        return WfFunctionResponse.builder()
                .id(wfFunction.getId().toString())
                .code(wfFunction.getCode())
                .name(wfFunction.getName())
                .detailUrl(wfFunction.getDetailUrl())
                .status(wfFunction.getStatus().getId())
                .build();
    }
}
