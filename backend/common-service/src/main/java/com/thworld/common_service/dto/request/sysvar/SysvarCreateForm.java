package com.thworld.common_service.dto.request.sysvar;

import com.thworld.common_service.entity.Sysvar;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SysvarCreateForm {
    @NotNull(message = "Required var name")
    @NotBlank(message = "Var name cannot be blank!")
    private String varName;

    @NotNull(message = "Required var value")
    @NotBlank(message = "Var value cannot be blank!")
    private String varValue;

    private String varDescription;

    public static Sysvar toEntity(SysvarCreateForm form) {
        return Sysvar.builder()
                .varName(form.getVarName())
                .varValue(form.getVarValue())
                .varDescription(form.getVarDescription())
                .build();
    }
}
