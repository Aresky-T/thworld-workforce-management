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
public class SysvarDetails {
    private String id;
    private String varName;
    private String varValue;
    private String varDescription;

    public static SysvarDetails toDTO(Sysvar sysvar) {
        return SysvarDetails.builder()
                .id(sysvar.getId().toString())
                .varName(sysvar.getVarName())
                .varValue(sysvar.getVarValue())
                .varDescription(sysvar.getVarDescription())
                .build();
    }
}
