package com.thworld.common_service.dto.sysvar;

import com.thworld.common_service.entity.Sysvar;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SysvarCreateForm {
    @NotNull(message = "Required var name")
    @NotBlank(message = "Var name cannot be blank!")
    @Pattern(
            regexp = "^[a-zA-Z0-9_]+$",
            message = "Invalid format: only alphanumeric characters and underscores are allowed, without spaces."
    )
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
