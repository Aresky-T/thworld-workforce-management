package com.thworld.common_service.dto.response.sysvar;

import com.thworld.common_service.entity.Sysvar;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SysvarResponse {
    private String id;
    private String varName;
    private String varValue;

    public static SysvarResponse toDTO(Sysvar sysvar) {
        return SysvarResponse.builder()
                .id(sysvar.getId().toString())
                .varName(sysvar.getVarName())
                .varValue(sysvar.getVarValue())
                .build();
    }
}
